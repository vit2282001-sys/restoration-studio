import Cocoa
import WebKit
import Security
import Foundation

private let appName = "Restoration Studio"
private let service = "com.restoration.studio.community.openai"

enum StudioError: LocalizedError {
    case message(String)
    var errorDescription: String? { if case let .message(s) = self { return s }; return "Ошибка" }
}

final class Keychain {
    private static let query: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: service,
        kSecAttrAccount as String: "OpenAI"
    ]
    static func get() throws -> String? {
        var q = query
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(q as CFDictionary, &item)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = item as? Data,
              let value = String(data: data, encoding: .utf8) else {
            throw StudioError.message("Не удалось прочитать Связку ключей (\(status)).")
        }
        return value
    }
    static func set(_ key: String) throws {
        let data = Data(key.utf8)
        let changes = [kSecValueData as String: data]
        var status = SecItemUpdate(query as CFDictionary, changes as CFDictionary)
        if status == errSecItemNotFound {
            var add = query
            add[kSecValueData as String] = data
            status = SecItemAdd(add as CFDictionary, nil)
        }
        guard status == errSecSuccess else { throw StudioError.message("Не удалось сохранить API-ключ (\(status)).") }
    }
    static func clear() throws {
        let status = SecItemDelete(query as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else {
            throw StudioError.message("Не удалось удалить API-ключ (\(status)).")
        }
    }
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
            case "hasKey": reply(id, .success(try Keychain.get() != nil))
            case "setKey":
                let key = try str(payload, "key").trimmingCharacters(in: .whitespacesAndNewlines)
                guard !key.isEmpty && key.count < 4096 else { throw StudioError.message("Некорректный ключ.") }
                try Keychain.set(key)
                reply(id, .success(true))
            case "clearKey": try Keychain.clear(); reply(id, .success(true))
            case "copy":
                let text = try str(payload, "text")
                NSPasteboard.general.clearContents()
                guard NSPasteboard.general.setString(text, forType: .string) else { throw StudioError.message("Не удалось скопировать запрос.") }
                reply(id, .success(true))
            case "open":
                let raw = try str(payload, "url")
                guard let url = URL(string: raw), url.scheme == "https",
                      let host = url.host, ["chatgpt.com", "platform.openai.com"].contains(host),
                      url.user == nil, url.password == nil, (url.port == nil || url.port == 443) else {
                    throw StudioError.message("Разрешены только ссылки ChatGPT и OpenAI.")
                }
                guard NSWorkspace.shared.open(url) else { throw StudioError.message("Не удалось открыть ссылку.") }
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
            case "api": try api(id, payload)
            default: throw StudioError.message("Неизвестная команда.")
            }
        } catch { reply(id, .failure(error)) }
    }
    private func export(_ id: String, _ p: [String: Any]) throws {
        let filename = try str(p, "filename"), text = try str(p, "text")
        let panel = NSSavePanel()
        panel.nameFieldStringValue = URL(fileURLWithPath: filename).lastPathComponent
        panel.canCreateDirectories = true
        panel.title = (englishUI ? "Save export" : "Сохранить экспорт")
        panel.beginSheetModal(for: window) { response in
            do {
                guard response == .OK, let url = panel.url else { self.reply(id, .success(false)); return }
                try Data(text.utf8).write(to: url, options: [.atomic])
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
    private func api(_ id: String, _ p: [String: Any]) throws {
        guard let key = try Keychain.get() else { throw StudioError.message("API-ключ не настроен.") }
        let model = try str(p, "model"), prompt = try str(p, "prompt")
        guard !model.isEmpty, model.count <= 100, !prompt.isEmpty, prompt.utf8.count <= 650_000 else {
            throw StudioError.message("Проверьте модель и объём контекста.")
        }
        let requestBody: [String: Any] = ["model": model, "input": prompt, "store": false, "max_output_tokens": 4000]
        var request = URLRequest(url: URL(string: "https://api.openai.com/v1/responses")!, timeoutInterval: 150)
        request.httpMethod = "POST"
        request.setValue("Bearer " + key, forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: requestBody)
        let configuration = URLSessionConfiguration.ephemeral
        configuration.timeoutIntervalForResource = 170
        let session = URLSession(configuration: configuration)
        session.dataTask(with: request) { data, response, error in
            defer { session.finishTasksAndInvalidate() }
            do {
                if let error = error { throw error }
                guard let http = response as? HTTPURLResponse, let data = data else { throw StudioError.message("Нет ответа API.") }
                let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
                guard (200..<300).contains(http.statusCode) else {
                    let msg = (obj["error"] as? [String: Any])?["message"] as? String ?? "Проверьте доступ, модель и баланс."
                    // Don't echo the user's API key even if a server message contains it.
                    throw StudioError.message("HTTP \(http.statusCode): " + msg.replacingOccurrences(of: key, with: "[ключ скрыт]"))
                }
                var texts: [String] = []
                for item in obj["output"] as? [[String: Any]] ?? [] {
                    for content in item["content"] as? [[String: Any]] ?? [] {
                        if content["type"] as? String == "output_text", let text = content["text"] as? String { texts.append(text) }
                        if content["type"] as? String == "refusal", let reason = content["refusal"] as? String { texts.append(reason) }
                    }
                }
                if texts.isEmpty, let direct = obj["output_text"] as? String { texts.append(direct) }
                guard !texts.isEmpty else { throw StudioError.message("API вернул ответ без текста. Проверьте модель и лимит.") }
                var text = texts.joined(separator: "\n\n")
                if obj["status"] as? String == "incomplete" { text += "\n\n[Ответ неполный: уточните запрос или модель.]"}
                self.reply(id, .success(text))
            } catch { self.reply(id, .failure(error)) }
        }.resume()
    }
}

let app = NSApplication.shared
let controller = StudioController()
app.setActivationPolicy(.regular)
app.delegate = controller
app.run()
