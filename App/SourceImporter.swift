import Foundation
import CryptoKit

// Text is streamed to disk, never into a giant WebKit message or state.json.
enum SourceImporter {
    static let wordLimit = 500_000_000
    static let extractionLimit = 1_000_000_000
    static let inlineLimit = 400_000
    static let chunkSize = 120_000
    static let wordExtensions = ["doc", "docx", "rtf"]

    static func sourceURL(bookmark: String) throws -> URL {
        guard let data = Data(base64Encoded: bookmark), data.count < 200_000 else {
            throw StudioError.message("Некорректная привязка файла. Выберите оригинал заново.")
        }
        var stale = false
        let url: URL
        do {
            url = try URL(resolvingBookmarkData: data, options: [.withoutUI, .withoutMounting],
                          relativeTo: nil, bookmarkDataIsStale: &stale)
        } catch {
            throw StudioError.message("Оригинал недоступен. Выберите файл заново.")
        }
        guard url.isFileURL, FileManager.default.fileExists(atPath: url.path) else {
            throw StudioError.message("Оригинал перемещён или недоступен. Выберите файл заново.")
        }
        return url
    }

    static func bookmark(_ url: URL) throws -> String {
        try url.bookmarkData(options: [.minimalBookmark], includingResourceValuesForKeys: nil, relativeTo: nil).base64EncodedString()
    }

    private static func fileSize(_ url: URL) throws -> Int {
        let values = try url.resourceValues(forKeys: [.fileSizeKey, .isRegularFileKey])
        guard values.isRegularFile == true, let size = values.fileSize else {
            throw StudioError.message("Выберите обычный файл.")
        }
        return size
    }

    // Only the fixed ZIP part (not images, relationships, macros, or arbitrary paths) is extracted.
    // Limit decompressed output and stream in small blocks to disk.
    private static func capture(_ executable: String, _ args: [String], to target: URL) throws {
        guard FileManager.default.createFile(atPath: target.path, contents: nil) else {
            throw StudioError.message("Не удалось создать временный файл.")
        }
        let handle = try FileHandle(forWritingTo: target)
        defer { try? handle.close() }
        let pipe = Pipe()
        let task = Process()
        task.executableURL = URL(fileURLWithPath: executable)
        task.arguments = args
        task.standardInput = FileHandle.nullDevice
        task.standardOutput = pipe
        task.standardError = FileHandle.nullDevice
        try task.run()
        defer {
            if task.isRunning { task.terminate() }
            try? pipe.fileHandleForReading.close()
            task.waitUntilExit()
        }
        var count = 0
        while let data = try pipe.fileHandleForReading.read(upToCount: 128 * 1024), !data.isEmpty {
            count += data.count
            guard count <= extractionLimit else {
                throw StudioError.message("Результат распаковки превышает 1 ГБ. Разделите исходный документ.")
            }
            try handle.write(contentsOf: data)
        }
        task.waitUntilExit()
        guard task.terminationStatus == 0 else {
            throw StudioError.message("Не удалось прочитать документ. Проверьте, не повреждён ли он, и доступен ли без пароля.")
        }
    }

    // A Word XML document has ordinary text in w:t; image data, hyperlinks,
    // properties, deleted text, and binary objects must not inflate the output.
    private static func extractDOCX(_ url: URL, to target: URL, temp: URL) throws {
        let xml = temp.appendingPathComponent("document.xml")
        try capture("/usr/bin/unzip", ["-p", url.path, "word/document.xml"], to: xml)
        guard let stream = InputStream(url: xml) else { throw StudioError.message("Не удалось открыть XML документа.") }
        guard FileManager.default.createFile(atPath: target.path, contents: nil) else {
            throw StudioError.message("Не удалось создать текстовый файл.")
        }
        let writer = try WordTextWriter(target: target)
        let parser = XMLParser(stream: stream)
        parser.shouldProcessNamespaces = true
        parser.shouldResolveExternalEntities = false
        parser.delegate = writer
        let ok = parser.parse()
        try writer.finish()
        guard ok else {
            throw StudioError.message("Ошибка разбора DOCX: " + (parser.parserError?.localizedDescription ?? "некорректный XML"))
        }
    }

    static func archiveURL(_ id: String, folder: URL) throws -> URL {
        guard id.count == 64, id.allSatisfy({ "0123456789abcdef".contains($0) }) else {
            throw StudioError.message("Некорректная ссылка на текст.")
        }
        let url = folder.appendingPathComponent(id + ".txt")
        guard FileManager.default.fileExists(atPath: url.path) else {
            throw StudioError.message("Полный текст не найден. Обновите из Word или импортируйте исходный файл повторно.")
        }
        return url
    }

    // Cut only at complete UTF-8 character boundaries. Textutil and Word XML
    // produce UTF-8; TXT/MD are specified as UTF-8.
    static func decode(_ data: Data, maxPrefix: Int? = nil) -> String {
        var bytes = Data(data.prefix(maxPrefix ?? data.count))
        if bytes.count < data.count {
            for _ in 0..<4 {
                if let text = String(data: bytes, encoding: .utf8) { return text }
                if !bytes.isEmpty { bytes.removeLast() }
            }
        }
        return String(decoding: bytes, as: UTF8.self)
    }

    static func extract(_ url: URL, folder: URL) throws -> [String: Any] {
        let ext = url.pathExtension.lowercased()
        guard wordExtensions.contains(ext) || ["txt", "md"].contains(ext) else {
            throw StudioError.message("Поддерживаются DOC, DOCX, RTF, TXT и MD.")
        }
        let size = try fileSize(url)
        guard size <= wordLimit else { throw StudioError.message("Файл превышает 500 МБ.") }
        let fm = FileManager.default
        try fm.createDirectory(at: folder, withIntermediateDirectories: true)
        let temp = fm.temporaryDirectory.appendingPathComponent("restoration-" + UUID().uuidString, isDirectory: true)
        try fm.createDirectory(at: temp, withIntermediateDirectories: false)
        defer { try? fm.removeItem(at: temp) }
        let output = temp.appendingPathComponent("full.txt")
        var method = "Текст UTF-8"
        let input = try FileHandle(forReadingFrom: url)
        let head = try input.read(upToCount: 4096) ?? Data()
        try input.close()
        let binary = head.starts(with: [0xd0,0xcf,0x11,0xe0,0xa1,0xb1,0x1a,0xe1])
        let zipped = head.starts(with: [0x50,0x4b,0x03,0x04])
        let rtf = head.starts(with: Array("{\\rtf".utf8))
        if zipped {
            try extractDOCX(url, to: output, temp: temp)
            method = "DOCX · основной текст документа"
        } else if binary {
            guard let helper = Bundle.main.executableURL?.deletingLastPathComponent().appendingPathComponent("WordBinary"),
                  fm.isExecutableFile(atPath: helper.path) else {
                throw StudioError.message("Отсутствует модуль чтения DOC. Повторите установку версии 2.2.0.")
            }
            do {
                try capture(helper.path, [url.path], to: output)
            } catch {
                throw StudioError.message("Не удалось прочитать структуру DOC. Откройте оригинал в Word и сохраните копию DOCX без пароля.")
            }
            method = "DOC · текст по таблице фрагментов Word"
        } else if rtf || wordExtensions.contains(ext) {
            let format = rtf ? "rtf" : ext
            try capture("/usr/bin/textutil", ["-format",format,"-convert","txt","-encoding","UTF-8","-stdout",url.path], to: output)
            method = "Системное извлечение текста"
        } else if head.starts(with: [0xff,0xfe]) || head.starts(with: [0xfe,0xff]) {
            try capture("/usr/bin/textutil", ["-format","txt","-inputencoding","UTF-16","-convert","txt","-encoding","UTF-8","-stdout",url.path], to: output)
            method = "Текст UTF-16"
        } else {
            try fm.copyItem(at: url, to: output)
        }
        let textBytes = try fileSize(output)
        let handle = try FileHandle(forReadingFrom: output)
        defer { try? handle.close() }
        let first = try handle.read(upToCount: inlineLimit + 4) ?? Data()
        let inline = SourceImporter.decode(first, maxPrefix: inlineLimit)
        let sample = inline.unicodeScalars
        if sample.filter({ $0.value == 0xfffd }).count > max(2, sample.count / 200) {
            throw StudioError.message("Не удалось определить кодировку. Сохраните копию в Word как DOCX или экспортируйте текст в UTF-8.")
        }
        // A content hash lets Word refresh preserve checks when the text did not change.
        try handle.seek(toOffset: 0)
        var hash = SHA256()
        var badText = false
        while let chunk = try handle.read(upToCount: 128 * 1024), !chunk.isEmpty {
            let controls = chunk.reduce(0) { total, byte in
                total + ((byte < 9 || (byte > 13 && byte < 32)) ? 1 : 0)
            }
            if controls > max(2, chunk.count / 200) { badText = true; break }
            hash.update(data: chunk)
        }
        guard !badText else {
            throw StudioError.message("Вместо текста обнаружены двоичные данные. Сохраните копию в Word как DOCX и импортируйте её. Старая запись сохранена.")
        }
        let digest = hash.finalize().map { String(format: "%02x", $0) }.joined()
        var result: [String: Any] = [
            "name": url.lastPathComponent, "text": inline, "bytes": textBytes, "method": method,
            "fingerprint": digest, "bookmark": (try? bookmark(url)) ?? ""
        ]
        // Long extracts are kept separately. The user can read them in bounded
        // chunks, export the full TXT, or use one excerpt in the local assistant.
        if textBytes > inlineLimit {
            let archive = folder.appendingPathComponent(digest + ".txt")
            if !fm.fileExists(atPath: archive.path) {
                try fm.moveItem(at: output, to: archive)
            }
            result["archiveID"] = digest
        }
        return result
    }

    static func chunk(_ id: String, index: Int, folder: URL) throws -> [String: Any] {
        let url = try archiveURL(id, folder: folder)
        let size = try fileSize(url)
        let count = max(1, (size + chunkSize - 1) / chunkSize)
        guard index >= 0 && index < count else { throw StudioError.message("Часть текста не найдена.") }
        let handle = try FileHandle(forReadingFrom: url)
        defer { try? handle.close() }
        let offset = index * chunkSize
        try handle.seek(toOffset: UInt64(offset))
        let data = try handle.read(upToCount: chunkSize + 3) ?? Data()
        let array = [UInt8](data)
        // A character starting before the next chunk belongs to this one.
        var start = 0
        while start < array.count && (array[start] & 0xC0) == 0x80 { start += 1 }
        var end = min(array.count, chunkSize)
        while end < array.count && (array[end] & 0xC0) == 0x80 { end += 1 }
        let text = String(decoding: array[min(start, end)..<end], as: UTF8.self)
        return ["text": text, "index": index, "count": count, "bytes": size]
    }
}

private final class WordTextWriter: NSObject, XMLParserDelegate {
    private let handle: FileHandle
    private var buffer = Data()
    private var count = 0
    private var textDepth = 0
    private var error: Error?
    private let namespaces = [
        "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
        "http://purl.oclc.org/ooxml/wordprocessingml/main"
    ]
    init(target: URL) throws {
        handle = try FileHandle(forWritingTo: target)
    }
    deinit { try? handle.close() }
    private func append(_ string: String, parser: XMLParser) {
        guard error == nil else { return }
        do {
            let data = Data(string.utf8)
            count += data.count
            guard count <= SourceImporter.extractionLimit else {
                throw StudioError.message("Извлечённый текст превышает 1 ГБ.")
            }
            buffer.append(data)
            if buffer.count >= 64 * 1024 {
                try handle.write(contentsOf: buffer)
                buffer.removeAll(keepingCapacity: true)
            }
        } catch let failure {
            error = failure
            parser.abortParsing()
        }
    }
    func parser(_ parser: XMLParser, didStartElement elementName: String, namespaceURI: String?,
                qualifiedName qName: String?, attributes attributeDict: [String : String] = [:]) {
        guard namespaces.contains(namespaceURI ?? "") else { return }
        switch elementName {
        case "t": textDepth += 1
        case "tab": append("\t", parser: parser)
        case "br", "cr": append("\n", parser: parser)
        default: break
        }
    }
    func parser(_ parser: XMLParser, foundCharacters string: String) {
        if textDepth > 0 { append(string, parser: parser) }
    }
    func parser(_ parser: XMLParser, didEndElement elementName: String, namespaceURI: String?, qualifiedName qName: String?) {
        guard namespaces.contains(namespaceURI ?? "") else { return }
        switch elementName {
        case "t": textDepth = max(0, textDepth - 1)
        case "p": append("\n", parser: parser)
        case "tc": append("\t", parser: parser)
        case "tr": append("\n", parser: parser)
        default: break
        }
    }
    func finish() throws {
        if let error = error { throw error }
        if !buffer.isEmpty { try handle.write(contentsOf: buffer); buffer.removeAll() }
        try handle.synchronize()
    }
}
