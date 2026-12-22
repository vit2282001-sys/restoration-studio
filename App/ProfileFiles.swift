import Foundation
import CryptoKit

struct ProfileFiles {
    struct Entry: Codable, Equatable {
        let size: Int64
        let sha256: String
    }
    struct Manifest: Codable {
        let version: Int
        let files: [String:Entry]
        let folders: [String]
        let originals: [String:String]
        let preferences: [String:String]
    }
    static let fm = FileManager.default
    static let invalid = StudioError.message("Неполная или повреждённая копия профиля.")
    static func space(_ directory: URL, _ bytes: Int64) throws {
        let free = try fm.attributesOfFileSystem(forPath: directory.path)[.systemFreeSize] as? NSNumber
        guard let free = free, bytes >= 0, free.int64Value - 64*1024*1024 >= bytes else {
            throw StudioError.message("Недостаточно свободного места или размер тома неизвестен.")
        }
    }
    static func digest(_ data: Data) -> String {
        SHA256.hash(data:data).map{String(format:"%02x",$0)}.joined()
    }
    static func regular(_ file: URL, directory: Bool = false) throws {
        let values = try file.resourceValues(forKeys:[.isSymbolicLinkKey,.isRegularFileKey,.isDirectoryKey])
        guard values.isSymbolicLink != true, directory ? values.isDirectory == true : values.isRegularFile == true else {throw invalid}
    }
    static func small(_ file: URL, limit: Int = 32000000) throws -> Data {
        try regular(file)
        guard let size = try file.resourceValues(forKeys:[.fileSizeKey]).fileSize, size <= limit else {throw invalid}
        return try Data(contentsOf:file)
    }
    // Enumerate actual children. Manifest strings are never used as extraction paths.
    static func walk(_ root: URL, prefix: String = "", folders: inout [String], files: inout [String:URL]) throws {
        try regular(root,directory:true)
        guard prefix.utf8.count < 2048 else {throw invalid}
        for file in try fm.contentsOfDirectory(at:root,includingPropertiesForKeys:nil) {
            try Task.checkCancellation()
            let key = prefix+file.lastPathComponent
            guard !key.contains("\\"), files.count+folders.count < 200000 else {throw invalid}
            if try file.resourceValues(forKeys:[.isDirectoryKey]).isDirectory == true {
                folders.append(key)
                try walk(file,prefix:key+"/",folders:&folders,files:&files)
            } else {
                try regular(file)
                files[key]=file
            }
        }
    }
    static func transfer(_ source: URL, to destination: URL? = nil) throws -> Entry {
        try regular(source)
        let attrs = try source.resourceValues(forKeys:[.fileSizeKey,.contentModificationDateKey])
        let input = try FileHandle(forReadingFrom:source)
        defer {try? input.close()}
        var out: FileHandle?
        if let dest = destination {
            try space(dest.deletingLastPathComponent(),Int64(attrs.fileSize ?? 0))
            try Data().write(to:dest,options:.withoutOverwriting)
            out = try FileHandle(forWritingTo:dest)
        }
        defer {try? out?.close()}
        var hash=SHA256(), count:Int64=0
        while true {
            try Task.checkCancellation()
            // FileHandle bridges through NSData. Drain each chunk on the worker thread.
            let more=try autoreleasepool { () throws -> Bool in
                guard let data=try input.read(upToCount:1048576), !data.isEmpty else {return false}
                hash.update(data:data);count+=Int64(data.count)
                try out?.write(contentsOf:data)
                return true
            }
            if !more {break}
        }
        try out?.synchronize()
        guard Int64(attrs.fileSize ?? -1)==count, attrs.contentModificationDate == (try URL(fileURLWithPath:source.path).resourceValues(forKeys:[.contentModificationDateKey])).contentModificationDate else {throw invalid}
        return Entry(size:count,sha256:hash.finalize().map{String(format:"%02x",$0)}.joined())
    }
    static func manifest(_ root: URL) throws -> Manifest {
        try regular(root,directory:true)
        let json=try small(root.appendingPathComponent("manifest.json"))
        guard try small(root.appendingPathComponent("SHA256"),limit:64)==Data(digest(json).utf8) else {throw invalid}
        let value=try JSONDecoder().decode(Manifest.self,from:json)
        guard value.version==1, value.files["web.frames"] != nil, value.files["data/state.json"] != nil else {throw invalid}
        return value
    }
    static func checkCatalog(_ root:URL, entries:[String:Entry]) throws {
        let catalog=root.appendingPathComponent("Library-v1/catalog.json")
        let pdfs=Set(entries.keys.filter{$0.hasPrefix("data/Library-v1/") && $0.hasSuffix(".pdf")})
        if entries["data/Library-v1/catalog.json"] == nil {
            guard pdfs.isEmpty else {throw invalid}
            return
        }
        // Decode metadata only. Do not materialise textPages or any PDF blobs.
        struct Catalog: Decodable {
            struct Item: Decodable {let sha256:String;let size:Int64?}
            let items:[Item]
        }
        let catalogData=try Data(contentsOf:catalog,options:.mappedIfSafe)
        for record in try JSONDecoder().decode(Catalog.self,from:catalogData).items {
            guard let file=entries["data/Library-v1/"+record.sha256+".pdf"],
                  record.sha256==file.sha256,record.size==nil || record.size==file.size else {throw invalid}
        }
    }
    static func copyTree(_ src: URL, _ dest: URL, saving: Bool, prefs: [String:String],
                         progress: @escaping (String)->Void) throws -> Manifest {
        let expected = saving ? nil : try manifest(src)
        let base=saving ? src : src.appendingPathComponent("data")
        let output=dest.appendingPathComponent("data")
        try fm.createDirectory(at:output,withIntermediateDirectories:false)
        var files=[String:URL](),folders=[String](),originals=expected?.originals ?? [:]
        try walk(base,folders:&folders,files:&files)
        if saving {
            if let resources=Bundle.main.resourceURL, fm.fileExists(atPath:resources.appendingPathComponent("open-pdfs").path) {
                let bundleName="StudioBundled"
                if !folders.contains(bundleName) {folders.append(bundleName)}
                let bundled=resources.appendingPathComponent("open-pdfs")
                for file in try fm.contentsOfDirectory(at:bundled,includingPropertiesForKeys:nil) where file.pathExtension.lowercased()=="pdf" {
                    let key=bundleName+"/"+file.lastPathComponent
                    if let old=files[key] {
                        guard try transfer(old)==transfer(file) else {throw invalid}
                    } else {files[key]=file}
                }
                let index=resources.appendingPathComponent("open-pdf-catalog.js")
                if files[bundleName+"/index.txt"]==nil {files[bundleName+"/index.txt"]=index}
            }
            if files["state.json"] == nil {
                try Data("{\"schema\":1,\"documents\":[]}".utf8).write(to:output.appendingPathComponent("state.json"))
            } else {
                let json=try JSONSerialization.jsonObject(with:small(base.appendingPathComponent("state.json"))) as? [String:Any]
                guard let docs=json?["documents"] as? [[String:Any]] else {throw invalid}
                for (i,doc) in docs.enumerated() {
                    guard let token=doc["sourceBookmark"] as? String,!token.isEmpty,let id=doc["id"] as? String else {continue}
                    let url=try SourceImporter.sourceURL(bookmark:token)
                    try regular(url)
                    if let existing=files.first(where:{$0.value.standardizedFileURL==url.standardizedFileURL}) {
                        originals[id]=existing.key;continue
                    }
                    let dir="Linked-"+UUID().uuidString
                    let name=dir+"/"+url.lastPathComponent
                    guard !name.contains("\\") else {throw invalid}
                    folders.append(dir);files[name]=url;originals[id]=name
                    progress("Оригинал · \(i+1)")
                }
            }
        } else if folders.sorted() != expected?.folders.sorted() {throw invalid}
        for dir in folders.sorted() {try fm.createDirectory(at:output.appendingPathComponent(dir),withIntermediateDirectories:false)}
        var entries=[String:Entry]()
        for (i,key) in files.keys.sorted().enumerated() {
            progress("Файлы · \(i+1) / \(files.count)")
            let name="data/"+key, target=output.appendingPathComponent(key)
            let entry=try transfer(files[key]!,to:target)
            if key.hasPrefix("Library-v1/"), key.hasSuffix(".pdf"),
               target.deletingPathExtension().lastPathComponent != entry.sha256 {throw invalid}
            if let expected=expected,expected.files[name] != entry {throw invalid}
            entries[name]=entry
        }
        if entries["data/state.json"]==nil {entries["data/state.json"]=try transfer(output.appendingPathComponent("state.json"))}
        try checkCatalog(output,entries:entries)
        let frames=dest.appendingPathComponent("web.frames")
        entries["web.frames"]=try transfer(saving ? frames : src.appendingPathComponent("web.frames"),to:saving ? nil : frames)
        if let expected=expected,entries != expected.files {throw invalid}
        let result=Manifest(version:1,files:entries,folders:folders,originals:originals,preferences:expected?.preferences ?? prefs)
        if saving {
            let data=try JSONEncoder().encode(result)
            try data.write(to:dest.appendingPathComponent("manifest.json"))
            try Data(digest(data).utf8).write(to:dest.appendingPathComponent("SHA256"))
            _=try manifest(dest)
        }
        for (i,key) in entries.keys.sorted().enumerated() {
            progress("Проверка SHA-256 · \(i+1) / \(entries.count)")
            guard try transfer(dest.appendingPathComponent(key))==entries[key] else {throw invalid}
        }
        if !saving {
            let file=output.appendingPathComponent("state.json")
            guard var json=try JSONSerialization.jsonObject(with:small(file)) as? [String:Any],
                  var docs=json["documents"] as? [[String:Any]],json["schema"] as? Int==1 else {throw invalid}
            if folders.contains("StudioBundled"),let resources=Bundle.main.resourceURL {
                for (key,entry) in entries where key.hasPrefix("data/StudioBundled/") && key.hasSuffix(".pdf") {
                    let name=URL(fileURLWithPath:key).lastPathComponent
                    guard try transfer(resources.appendingPathComponent("open-pdfs").appendingPathComponent(name))==entry else {
                        throw StudioError.message("Копия требует совместимого встроенного каталога.")
                    }
                }
            }
            for i in docs.indices {
                docs[i].removeValue(forKey:"sourceBookmark")
                if let id=docs[i]["id"] as? String, let key=originals[id] {
                    guard files.keys.contains(key) else {throw invalid}
                    docs[i]["sourceBookmark"]=try SourceImporter.bookmark(output.appendingPathComponent(key))
                }
            }
            json["documents"]=docs
            try JSONSerialization.data(withJSONObject:json).write(to:file,options:.atomic)
        }
        return result
    }
}
