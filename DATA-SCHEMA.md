# Карта данных и миграций

Срез 2.7.0. Имена ниже нужны для поиска в исходниках. Перечни полей сокращены. Не сериализовать записи заново только по этому описанию.

| Слой | Представление и связь |
|---|---|
| Реестр Mac | `~/Library/Application Support/RestorationStudioCommunity/state.json`, схема 1. `documents[]` с уникальным `id`, полями `title, subtitle, year, inventory, physical, stage, notes, form` и коллекциями `checks, issues, milestones, audit`. Рядом `Extracts/` и при настройке `word-template.docx`, `word-template.json` |
| Реестр браузера | IndexedDB `restoration-studio-1` v2. Хранилище `records`, ключ `registry`. В `settings` есть `word-template`. Старый резервный путь localStorage `restoration-studio-community-v1` при недоступности IndexedDB |
| Исследования | В settings ключи с префиксом `research:`. Среди них `profile`, `archive`, `monitor`, `saved`, `lab:<id>`, `note:<id>:<page>`, `desk`, `pendingPDF`, `scientific-directory-v1`. В лаборатории новые записи идут первыми, сохраняются комментарий, источник, цитата и двоичное `attachment.bytes` (ArrayBuffer) |
| PDF | IndexedDB `studio-reference-texts` v2. В `pdfs` ключ `id`, поля `blob`, `sha256` и `textPages[]` с `page, text, ocr`. Страницы с единицы. Учитывать `articles` и `pdf-ui-state` с историей и закладками |
| Управляемые PDF Mac | Относительно каталога реестра `Library-v1/catalog.json`, записи с указателями и `textPages`, оригиналы `<sha256>.pdf`. Встроенные PDF поставляются отдельно |
| Указатель | `Resources/library-manifest.json`, schema и revision 1, `organizations` и `publications`. Идентификатор публикации отличается от идентичности бинарного файла |

Данные WebKit на этом Mac обнаружены в `~/Library/WebKit/com.restoration.studio.community`. Предпочтения языка и темы также зависят от UserDefaults. Не исправлять файлы WebKit вручную. Windows Electron использует профиль Chromium. Уточнять фактический путь для установленной упаковки. Браузер, локальный сервер и файл HTML могут иметь разные области хранения.

## Формат переноса

В `Resources/app.js` функции `projectArchive` и `restoreProjects` работают с ZIP32 и `workspace.json` схемы `studio.workspace.1`. Настройки и лабораторные файлы передаются с `attachments/`. Полный режим добавляет статьи и `pdf/` с локальными файлами, в том числе из управляемой коллекции, и данными чтения. Встроенные издания требуют совпадения идентификаторов и хешей в совместимой сборке. `portableField` исключает `sourceBookmark`, `sourceFileName`, `sourceLink`, `sourceArchiveID`. Мост Mac передаёт архив частями по 2 МиБ через archiveStart, archivePart, archiveFinish, archiveCancel. Формирование архива по-прежнему требует памяти.

## Условия для будущей миграции

1. Зафиксировать версии схем, число объектов, уникальные ID и контрольные суммы на копии. Не использовать заголовок, DOI или один URL как единственный ключ слияния. Один адрес может вести к выпуску и к статье.
2. Сохранить незнакомые поля, прежние ссылки, порядок исследований, байты и соответствие страниц. Отсутствие нового поля цвета допустимо для старой карточки. Для объединений оставить таблицу соответствия и проверить обратные ссылки.
3. Проверить повтор миграции, отказ записи, недостаток места и перезапуск. Общей транзакции реестра и двух IndexedDB пока нет. Не заменять старый профиль до сверки и проверенного отката.

research:downloadJournal в settings содержит массив записей id, source, url, size, expectedHash, hash, attempts, lastAttempt, received, status, error, partial, temp. Размер может быть null. Полученный хеш отделён от ожидаемого. partial=false и temp=null означают повтор с начала. research:pendingPDF сохранён для совместимости. Заметки выбираются курсором по префиксу research:note:<id>: с числовым окончанием.
