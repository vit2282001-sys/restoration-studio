import Foundation
enum StudioError: LocalizedError {
    case message(String)
    var errorDescription: String? {
        switch self { case .message(let s): return s }
    }
}
@main
struct Smoke {
    static func main() {
        let model = CommandLine.arguments.contains("8b") ? "qwen3:8b" : "qwen3:4b"
        func fail(_ text: String) -> Never { print(text); exit(1) }
        func check(_ op: String, then callback: @escaping (Any) -> Void) {
            do {
                try LocalEditor.shared.run(["model": model, "op": op, "input": "Проверяемый фрагмент: На холсте зафиксирована утратта грунта."]) { result in
                    switch result {
                    case .success(let value): callback(value)
                    case .failure(let error): fail(error.localizedDescription)
                    }
                }
            } catch { fail(error.localizedDescription) }
        }
        check("status") { value in
            guard (value as? Bool) == true else { fail("Загрузите " + model + " в редакторе.") }
            check("chat") { answer in
                guard let response = answer as? String, !response.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { fail("Чат не вернул ответ.") }
                print("Локальный чат ответил.")
                testEditor()
            }
        }
        func testEditor() {
            check("review") { result in
                guard let text = result as? String,
                      let obj = try? JSONSerialization.jsonObject(with: Data(text.utf8)) as? [String:Any],
                      let issues = obj["issues"] as? [[String:Any]] else { fail("Некорректный ответ Qwen.") }
                print(text)
                print("Ответ модели получен. Число замечаний", issues.count)
                check("unload") { _ in
                    if !issues.contains(where: { ($0["quote"] as? String ?? "").contains("утратта") && ($0["replacement"] as? String ?? "").contains("утрата") }) {
                        fail("Связь работает, но модель пропустила тестовую опечатку или не предложила точную замену.")
                    }
                    print("PASS. Проверка опечатки и выгрузка выполнены.")
                    exit(0)
                }
            }
        }
        RunLoop.main.run()
    }
}
