import Cocoa
import WebKit
import Foundation

private let appName = "Restoration Studio"

enum StudioError: LocalizedError {
    case message(String)
    var errorDescription: String? { if case let .message(s) = self { return s }; return "Ошибка" }
}

final class StudioController: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, NSWindowDelegate {
    private var window: NSWindow!
    private var web: WKWebView!
    private var resources: URL!
    private var appData: URL {
        get throws {
            let folder = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                                     appropriateFor: nil, create: true)
                    .appendingPathComponent("RestorationStudioCommunity", isDirectory: true)
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            return folder.appendingPathComponent("state.json")
        }
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let resourceURL = Bundle.main.resourceURL else { fatalError("Missing resources") }
        resources = resourceURL
        let config = WKWebViewConfiguration()
        config.userContentController.add(self, name: "restoration")
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.allowsBackForwardNavigationGestures = false
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 840),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered, defer: false)
        applyTheme()
        window.title = appName
        window.minSize = NSSize(width: 780, height: 560)
        window.contentView = web
        window.center()
        window.delegate = self
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        makeMenu()
        web.loadFileURL(resourceURL.appendingPathComponent("index.html"), allowingReadAccessTo: resourceURL)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    private var englishUI: Bool { UserDefaults.standard.string(forKey: "language") == "en" }
    private func applyTheme() {
        switch UserDefaults.standard.string(forKey: "theme") {
        case "dark": NSApp.appearance = NSAppearance(named: .darkAqua)
        case "light": NSApp.appearance = NSAppearance(named: .aqua)
        default: NSApp.appearance = nil
        }
    }
    private func makeMenu() {
        let bar = NSMenu()
        let root = NSMenuItem()
        bar.addItem(root)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: (englishUI ? "About Restoration Studio" : "О приложении"), action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: (englishUI ? "Quit \(appName)" : "Завершить \(appName)"), action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        root.submenu = appMenu
        let edit = NSMenuItem(); bar.addItem(edit)
        let menu = NSMenu(title: (englishUI ? "Edit" : "Правка"))
        for (label, selector, key) in [
            ((englishUI ? "Undo" : "Отменить"), "undo:", "z"), ((englishUI ? "Redo" : "Повторить"), "redo:", "Z"), ((englishUI ? "Cut" : "Вырезать"), "cut:", "x"),
            ((englishUI ? "Copy" : "Копировать"), "copy:", "c"), ((englishUI ? "Paste" : "Вставить"), "paste:", "v"), ((englishUI ? "Select All" : "Выбрать всё"), "selectAll:", "a")
        ] { menu.addItem(withTitle: label, action: NSSelectorFromString(selector), keyEquivalent: key) }
        edit.submenu = menu
        NSApp.mainMenu = bar
    }
    // Never allow remote documents to run inside the privileged bridge WebView.
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url, url.isFileURL,
           url.standardizedFileURL.deletingLastPathComponent().path == resources.standardizedFileURL.path {
            decisionHandler(.allow)
        } else { decisionHandler(.cancel) }
    }
    private func reply(_ id: String, _ result: Result<Any, Error>) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            var value: [String: Any]
            switch result {
            case .success(let output): value = ["ok": true, "value": output]
            case .failure(let error): value = ["ok": false, "error": error.localizedDescription]
            }
            self.web.callAsyncJavaScript("window.nativeReply(id, result)", arguments: ["id": id, "result": value],
                                         in: nil, in: .page, completionHandler: nil)
        }
    }
    private func str(_ p: [String: Any], _ name: String) throws -> String {
        guard let val = p[name] as? String else { throw StudioError.message("Отсутствует параметр \(name).") }
        return val
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame,
              let frameURL = message.frameInfo.request.url, frameURL.isFileURL,
              frameURL.standardizedFileURL.deletingLastPathComponent().path == resources.standardizedFileURL.path,
              let body = message.body as? [String: Any],
              let id = body["id"] as? String, let action = body["action"] as? String,
              let payload = body["payload"] as? [String: Any] else { return }
        do {
            switch action {
            case "preferences":
                let defaults = UserDefaults.standard
                if let language = payload["language"] as? String, ["ru","en"].contains(language),
                   let theme = payload["theme"] as? String, ["light","dark","system"].contains(theme) {
                    defaults.set(language, forKey: "language")
                    defaults.set(theme, forKey: "theme")
                    applyTheme()
                    makeMenu()
                }
                reply(id, .success(["language": englishUI ? "en" : "ru", "theme": defaults.string(forKey: "theme") ?? "system"]))
            case "load":
                let url = try appData
                if FileManager.default.fileExists(atPath: url.path) {
                    let bytes = try Data(contentsOf: url)
                    let data = try JSONSerialization.jsonObject(with: bytes)
                    reply(id, .success(data))
                } else { reply(id, .success(NSNull())) }
            case "save":
                guard let obj = payload["state"] as? [String: Any], JSONSerialization.isValidJSONObject(obj),
                      obj["schema"] as? Int == 1 else { throw StudioError.message("Некорректные данные реестра.") }
                let bytes = try JSONSerialization.data(withJSONObject: obj, options: [.prettyPrinted, .sortedKeys])
                guard bytes.count <= 30_000_000 else { throw StudioError.message("Реестр превышает 30 МБ. Экспортируйте архив.") }
                try bytes.write(to: try appData, options: [.atomic])
                reply(id, .success(true))
            case "copy":
                let text = try str(payload, "text")
                NSPasteboard.general.clearContents()
                guard NSPasteboard.general.setString(text, forType: .string) else { throw StudioError.message("Не удалось скопировать запрос.") }
                reply(id, .success(true))
            case "export": try export(id, payload)
            case "importBackup": openFile(id, source: false)
            case "importSource": openFile(id, source: true)
            case "chooseWord": chooseWord(id)
            case "openWord": try openWord(id, payload)
            case "refreshSource":
                let url = try SourceImporter.sourceURL(bookmark: try str(payload, "bookmark"))
                importSource(id, url: url)
            case "readExtract":
                let archiveID = try str(payload, "archiveID")
                guard let index = payload["index"] as? Int else { throw StudioError.message("Выберите часть текста.") }
                let folder = try sourceFolder()
                DispatchQueue.global(qos: .userInitiated).async {
                    do { self.reply(id, .success(try SourceImporter.chunk(archiveID, index: index, folder: folder))) }
                    catch { self.reply(id, .failure(error)) }
                }
            case "exportExtract": try exportExtract(id, payload)
            case "openDataFolder":
                let url = try appData.deletingLastPathComponent()
                guard NSWorkspace.shared.open(url) else { throw StudioError.message("Не удалось открыть папку данных.") }
                reply(id, .success(true))
            case "localEditor": try LocalEditor.shared.run(payload) { self.reply(id, $0) }
            case "getOllama": reply(id, .success(NSWorkspace.shared.open(URL(string: "https://ollama.com/download/mac")!)))

            default: throw StudioError.message("Неизвестная команда.")
            }
        } catch { reply(id, .failure(error)) }
    }
    private func export(_ id: String, _ p: [String: Any]) throws {
        let filename = try str(p, "filename"), text = try str(p, "text")
        let bytes: Data
        if p["docx"] as? Bool == true {
            guard filename.hasSuffix(".docx"), let data = Data(base64Encoded: text),
                  data.starts(with: [0x50, 0x4b, 0x03, 0x04]) else {
                throw StudioError.message("Не удалось сформировать DOCX.")
            }
            bytes = data
        } else {
            bytes = Data(text.utf8)
        }
        let panel = NSSavePanel()
        panel.nameFieldStringValue = URL(fileURLWithPath: filename).lastPathComponent
        panel.canCreateDirectories = true
        panel.title = (englishUI ? "Save export" : "Сохранить экспорт")
        panel.beginSheetModal(for: window) { response in
            do {
                guard response == .OK, let url = panel.url else { self.reply(id, .success(false)); return }
                try bytes.write(to: url, options: [.atomic])
                self.reply(id, .success(true))
            } catch { self.reply(id, .failure(error)) }
        }
    }
    private func sourceFolder() throws -> URL {
        let folder = try appData.deletingLastPathComponent().appendingPathComponent("Extracts", isDirectory: true)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder
    }
    private func importSource(_ id: String, url: URL) {
        DispatchQueue.global(qos: .userInitiated).async {
            do {
                let extracted = try SourceImporter.extract(url, folder: self.sourceFolder())
                self.reply(id, .success(extracted))
            } catch { self.reply(id, .failure(error)) }
        }
    }
    private func openFile(_ id: String, source: Bool) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = false
        panel.canChooseFiles = true
        panel.allowedFileTypes = source ? ["doc", "docx", "rtf", "txt", "md"] : ["json"]
        panel.title = source ? (englishUI ? "Import report (up to 500 MB)" : "Импорт паспорта (до 500 МБ)") : (englishUI ? "Select backup" : "Выбрать резервную копию")
        panel.beginSheetModal(for: window) { response in
            guard response == .OK, let url = panel.url else { self.reply(id, .success(NSNull())); return }
            if source { self.importSource(id, url: url); return }
            DispatchQueue.global(qos: .userInitiated).async {
                do {
                    let size = (try url.resourceValues(forKeys: [.fileSizeKey])).fileSize ?? 0
                    guard size <= 45_000_000 else {
                        throw StudioError.message("Резервная копия превышает 45 МБ.")
                    }
                    let text = try String(contentsOf: url, encoding: .utf8)
                    self.reply(id, .success(["name": url.lastPathComponent, "text": text]))
                } catch { self.reply(id, .failure(error)) }
            }
        }
    }
    private func chooseWord(_ id: String) {
        let panel = NSOpenPanel()
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = false
        panel.canChooseFiles = true
        panel.allowedFileTypes = SourceImporter.wordExtensions
        panel.title = (englishUI ? "Select original for Microsoft Word" : "Выберите оригинал паспорта для редактирования в Microsoft Word")
        panel.beginSheetModal(for: window) { response in
            guard response == .OK, let url = panel.url else { self.reply(id, .success(NSNull())); return }
            do { self.reply(id, .success(["name": url.lastPathComponent, "bookmark": try SourceImporter.bookmark(url)])) }
            catch { self.reply(id, .failure(error)) }
        }
    }
    private func openWord(_ id: String, _ p: [String: Any]) throws {
        let url = try SourceImporter.sourceURL(bookmark: try str(p, "bookmark"))
        guard SourceImporter.wordExtensions.contains(url.pathExtension.lowercased()) else {
            throw StudioError.message("Для редактирования в Word выберите DOC, DOCX или RTF.")
        }
        guard let word = NSWorkspace.shared.urlForApplication(withBundleIdentifier: "com.microsoft.Word") else {
            throw StudioError.message("Microsoft Word не установлен на этом Mac.")
        }
        let configuration = NSWorkspace.OpenConfiguration()
        configuration.activates = true
        NSWorkspace.shared.open([url], withApplicationAt: word, configuration: configuration) { _, error in
            if let error = error { self.reply(id, .failure(error)) }
            else { self.reply(id, .success(true)) }
        }
    }
    private func exportExtract(_ id: String, _ p: [String: Any]) throws {
        let url = try SourceImporter.archiveURL(try str(p, "archiveID"), folder: sourceFolder())
        let filename = try str(p, "filename")
        let panel = NSSavePanel()
        panel.nameFieldStringValue = URL(fileURLWithPath: filename).lastPathComponent
        panel.canCreateDirectories = true
        panel.title = (englishUI ? "Save full extracted text" : "Сохранить полный извлечённый текст")
        panel.beginSheetModal(for: window) { response in
            guard response == .OK, let target = panel.url else { self.reply(id, .success(false)); return }
            DispatchQueue.global(qos: .userInitiated).async {
                let fm = FileManager.default
                // Copy via a temporary sibling to avoid partial or destructive output.
                let temp = target.deletingLastPathComponent().appendingPathComponent(".restoration-export-" + UUID().uuidString)
                defer { try? fm.removeItem(at: temp) }
                do {
                    try fm.copyItem(at: url, to: temp)
                    if fm.fileExists(atPath: target.path) {
                        _ = try fm.replaceItemAt(target, withItemAt: temp)
                    } else { try fm.moveItem(at: temp, to: target) }
                    self.reply(id, .success(true))
                } catch { self.reply(id, .failure(error)) }
            }
        }
    }

}

let app = NSApplication.shared
let controller = StudioController()
app.setActivationPolicy(.regular)
app.delegate = controller
app.run()
