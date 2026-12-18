import Foundation

// Build with App/SourceImporter.swift (without the application's AppKit main).
enum StudioError: LocalizedError {
    case message(String)
    var errorDescription: String? { if case let .message(s) = self { return s }; return "Ошибка" }
}
func check(_ value: @autoclosure () -> Bool, _ label: String) {
    guard value() else { fatalError("FAIL: " + label) }
}

@main
struct NativeImportTest {
    static func main() throws {
        let fm = FileManager.default
        let temp = fm.temporaryDirectory.appendingPathComponent("restoration-native-test-" + UUID().uuidString, isDirectory: true)
        try fm.createDirectory(at: temp, withIntermediateDirectories: true)
        defer { try? fm.removeItem(at: temp) }
        let word = temp.appendingPathComponent("word", isDirectory: true)
        let media = word.appendingPathComponent("media", isDirectory: true)
        try fm.createDirectory(at: media, withIntermediateDirectories: true)
        let xml = word.appendingPathComponent("document.xml")
        _ = fm.createFile(atPath: xml.path, contents: nil)
        let handle = try FileHandle(forWritingTo: xml)
        let head = "<?xml version=\"1.0\" encoding=\"UTF-8\"?><w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\"><w:body>"
        let text = "Сохранность: грунт, авторская живопись 🎨. "
        let paragraph = "<w:p><w:r><w:t>" + String(repeating: text, count: 250) + "</w:t></w:r></w:p>"
        let paragraphData = Data(paragraph.utf8)
        try handle.write(contentsOf: Data(head.utf8))
        // Over 25 MB of genuine extracted text, not merely attachment bytes.
        for _ in 0..<1600 { try handle.write(contentsOf: paragraphData) }
        try handle.write(contentsOf: Data("<w:p><w:r><w:t>КОНЕЦ-ПАСПОРТА</w:t></w:r></w:p></w:body></w:document>".utf8))
        try handle.close()
        // Large media entry is never read as document text.
        try Data(repeating: 0x41, count: 28_000_000).write(to: media.appendingPathComponent("image.bin"))
        let archive = temp.appendingPathComponent("large.docx")
        let zip = Process()
        zip.executableURL = URL(fileURLWithPath: "/usr/bin/zip")
        zip.currentDirectoryURL = temp
        zip.arguments = ["-0", "-q", "-r", archive.path, "word"]
        try zip.run(); zip.waitUntilExit()
        check(zip.terminationStatus == 0, "create fixture ZIP")
        let docxBytes = (try archive.resourceValues(forKeys: [.fileSizeKey])).fileSize ?? 0
        check(docxBytes > 45_000_000, "input passes former 45 MB limit")
        let dataFolder = temp.appendingPathComponent("Extracts", isDirectory: true)
        let result = try SourceImporter.extract(archive, folder: dataFolder)
        let bytes = result["bytes"] as! Int
        let id = result["archiveID"] as! String
        check(bytes > 25_000_000, "large real extracted text passes former limit")
        check((result["text"] as! String).utf8.count <= SourceImporter.inlineLimit, "bounded preview")
        check((result["method"] as? String)?.hasPrefix("DOCX") == true, "direct DOCX path")
        let full = try SourceImporter.archiveURL(id, folder: dataFolder)
        let actual = (try full.resourceValues(forKeys: [.fileSizeKey])).fileSize
        check(actual == bytes, "full text retained")
        var concatenated = Data()
        let count = (bytes + SourceImporter.chunkSize - 1) / SourceImporter.chunkSize
        for i in 0..<count {
            let chunk = try SourceImporter.chunk(id, index: i, folder: dataFolder)
            let str = chunk["text"] as! String
            check(!str.contains("\u{FFFD}"), "UTF-8 boundaries")
            concatenated.append(contentsOf: str.utf8)
        }
        let fullData = try Data(contentsOf: full)
        // Match the fixture body exactly, excluding ZIP metadata and media bytes.
        let expectedParagraph = String(repeating: text, count: 250) + "\n"
        let expected = String(repeating: expectedParagraph, count: 1600) + "КОНЕЦ-ПАСПОРТА\n"
        check(fullData == Data(expected.utf8), "exact DOCX body without embedded media")
        check(concatenated == fullData, "all chunks reproduce complete source")
        check(String(decoding: concatenated.suffix(100), as: UTF8.self).contains("КОНЕЦ-ПАСПОРТА"), "last text retained")
        let second = try SourceImporter.extract(archive, folder: dataFolder)
        check(second["fingerprint"] as? String == result["fingerprint"] as? String, "unchanged fingerprint")
        check(second["archiveID"] as? String == id, "deduplicated archive")
        let bookmark = try SourceImporter.bookmark(archive)
        let resolved = try SourceImporter.sourceURL(bookmark: bookmark)
        check(resolved.resolvingSymlinksInPath().path == archive.resolvingSymlinksInPath().path, "Word original bookmark")
        let rtf = temp.appendingPathComponent("small.rtf")
        try Data("{\\rtf1\\ansi A small RTF document.}".utf8).write(to: rtf)
        let small = try SourceImporter.extract(rtf, folder: dataFolder)
        check((small["text"] as! String).contains("A small RTF document."), "RTF textutil")
        check(small["archiveID"] == nil, "small text inline")
        print("PASS: DOCX >25 MB extracted text, embedded media ignored, complete archive, UTF-8 chunk boundaries, stable hash, original bookmark, RTF.")
    }
}
