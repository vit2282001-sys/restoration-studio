import Foundation
enum StudioError: LocalizedError { case message(String) }

@main struct ProfileFileTests {
    static func mustFail(_ body:() throws -> Void) {
        do {try body();fatalError("expected failure")}catch {}
    }
    static func main() async throws {
        let fm=FileManager.default
        let root=fm.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        try fm.createDirectory(at:root,withIntermediateDirectories:false)
        defer {try? fm.removeItem(at:root)}
        func folder(_ name:String) throws -> URL {
            let url=root.appendingPathComponent(name)
            try fm.createDirectory(at:url,withIntermediateDirectories:false)
            return url
        }
        let data=try folder("profile"),copy=try folder("copy"),dest=try folder("dest")
        let original=root.appendingPathComponent("linked.docx")
        try Data([1,2,3]).write(to:original)
        let doc=["id":"case","sourceBookmark":try SourceImporter.bookmark(original)]
        try JSONSerialization.data(withJSONObject:["schema":1,"documents":[doc]]).write(to:data.appendingPathComponent("state.json"))
        try Data([7,8]).write(to:data.appendingPathComponent("word-template.docx"))
        try Data([9,10]).write(to:copy.appendingPathComponent("web.frames"))
        var progress=0
        let meta=try ProfileFiles.copyTree(data,copy,saving:true,prefs:["language":"ru"]){_ in progress+=1}
        precondition(progress>0 && meta.originals.count==1)
        let restored=try ProfileFiles.copyTree(copy,dest,saving:false,prefs:[:]){_ in}
        precondition(meta.files==restored.files && restored.preferences["language"]=="ru")
        let state=try JSONSerialization.jsonObject(with:Data(contentsOf:dest.appendingPathComponent("data/state.json"))) as! [String:Any]
        let token=(state["documents"] as! [[String:String]])[0]["sourceBookmark"]!
        let rebound=try SourceImporter.sourceURL(bookmark:token)
        let bytes=try Data(contentsOf:rebound)
        precondition(rebound != original && bytes==Data([1,2,3]))
        mustFail{try ProfileFiles.space(root,Int64.max)}
        let task=Task { () throws -> Void in
            withUnsafeCurrentTask{$0?.cancel()}
            _=try ProfileFiles.transfer(original)
        }
        do {try await task.value;fatalError("cancelled read succeeded")}catch is CancellationError {}
        let bad=copy.appendingPathComponent("data/word-template.docx")
        try Data([0]).write(to:bad)
        mustFail{_=try ProfileFiles.copyTree(copy,try folder("broken"),saving:false,prefs:[:]){_ in}}
        try fm.createSymbolicLink(at:data.appendingPathComponent("escape"),withDestinationURL:root)
        mustFail{_=try ProfileFiles.copyTree(data,try folder("link"),saving:true,prefs:[:]){_ in}}
        try Data([0]).write(to:copy.appendingPathComponent("manifest.json"))
        mustFail{_=try ProfileFiles.manifest(copy)}
        print("Profile files OK")
    }
}
