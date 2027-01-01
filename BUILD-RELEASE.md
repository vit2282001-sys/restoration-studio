# Сборка и проверка 2.7.0

Работать из корня существующего клона. Для воспроизводимой проверки неизменённого кода использовать отдельную рабочую копию нужного SHA без пользовательских данных. Версию сверять в README, CHANGELOG, App/Info.plist (2.7.0, build 18), Windows/electron/package.json, интерфейсе, pack.py, именах артефактов и обоих workflow. Не менять идентификаторы хранилищ вслед за номером версии.

## Общая проверка

Команды для bash, Node 24, Python 3.12. Генератор записывает HTML, поэтому сначала проверить отсутствие местных правок файла. Для изменений ресурсов проверить и включить ожидаемый diff генерации, затем повторить проверку чистого состояния.

```bash
set -e
git status -sb
for testfile in Tests/*.cjs; do node "$testfile"; done
python3 Tests/standalone_pack.py
python3 QA/pack.py
git diff --exit-code -- Restoration-Reference-2.7.0-Windows.html
node QA/holdout.cjs
node QA/context-check.cjs
```

На Windows использовать Python с явным UTF-8 для текстовых операций в скриптах и проверять одинаковые переводы строк. В PowerShell проверять код возврата каждого процесса. На Ubuntu 24.04 в отдельном Python-окружении повторить Chromium из [macos.yml](.github/workflows/macos.yml).

```bash
set -e
python -m pip install playwright==1.60.0
python -m playwright install --with-deps chromium --only-shell
for scenario in persistence network research laboratory unified directory; do
  python "QA/$scenario.py"
done
```

`QA/publisher-live.py` требует сеть и PDF.js. `QA/full-library.py` обращается к локальным оригиналам. До запуска проверить пути, зависимости и изоляцию профилей. Не передавать личный комплект в CI. Измерения QA читать по [отчёту](VALIDATION-REPORT.md).

## Платформы

На Mac с инструментами Xcode проверить сценарии сборки, затем выполнить в чистой копии.

```bash
set -e
bash check-macos.command
CI=true GITHUB_ACTIONS=true bash build-dmg.command
CI=true GITHUB_ACTIONS=false STUDIO_ARCH=x86_64 bash build-dmg.command
```

Для Windows x64 смотреть [windows.yml](.github/workflows/windows.yml). В Windows/electron выполнить `npm install`, затем `npm run dist:win`. Установщик NSIS и portable искать в `dist/windows/` от корня. Отдельная упаковка `python QA/windows.py electron.zip pdf.tgz` требует входных файлов с ожидаемыми контрольными суммами. Успех задания windows основной проверки не заменяет отдельную сборку Electron.

## Контроль выпуска

1. Просмотреть полный diff и состав исходного ZIP, исключить частные данные и проверить права на каждый включённый PDF. Сверить SHA исходников с адресатом PR. Проверить три задания основной проверки и ручной Windows workflow на соответствующей ветке.
2. Для двух DMG, Source.zip, Windows-x64.zip, Portable.exe и x64.exe сверить `shasum -a 256 -c SHA256SUMS` из каталога пакетов на Mac. Для приложения выполнить `codesign --verify --deep --strict "Restoration Studio.app"`. Отдельно проверить доверенную подпись, запуск и восстановление на целевых ОС.
3. Сравнить семь файлов черновика, README, About и CHANGELOG с результатами. После изменения документации старый архив исходников уже не содержит последний комплект документов. Не выдавать его за новый SHA.
4. Изменять GitHub только по заданию. Обычный push ветки без force, повторная проверка CI, затем обновление черновика. Не создавать релизный тег ради теста, он запускает сборку. Слияние и стабильная публикация — отдельные решения. Сохранять прежние выпуски.

## Дополнительные проверки 2.7.0

Из корня выполнить python3 -B QA/test_snapshot.py. Команды python3 QA/profile_snapshot.py save SOURCE ARCHIVE и restore ARCHIVE DESTINATION принимают каталог закрытой копии и новые пути. В нативной сборке запустить --test-reference --test-workspace на macOS 14+. Для снимка отдельно запустить --test-reference --test-migration --test-desk с STUDIO_QA_PROFILE на восстановленном каталоге, содержащем Library-v1. Результат build/desk-native.png хранить локально.

Блок A добавляет App/ProfileFiles.swift в сборку приложения, Tests/profile-files.swift в check-macos.command и QA/profile-stream.py в Chromium. Ветку проверять с python3 QA/pack.py и git diff --exit-code по standalone. Функция полной папки относится к нативному окну, для проверки нужен macOS 14+. Не распространять изолированные QA-сборки с изменёнными путями.
## I.1 · установка на данном Mac

Единственный рабочий путь /Applications/Restoration Studio.app. До замены закрой программу и сверь полную резервную копию данных и архив предыдущей сборки. Обновляй только этот пакет. Не оставляй в Spotlight исполняемые копии, включая FIXED, NEW, Preview2, FINAL. Тестовые приложения после проверки архивируй или перемещай в Корзину.

Для данной установки используйте STUDIO_WORKING_INSTALLATION=1 bash install-macos.command после закрытия и сверки полной копии профиля. Установщик дополнительно архивирует старый пакет и сверяет распаковку. Проверить codesign --verify --deep --strict, версию и коммит в меню. Для тестов используйте --build-only с распаковкой во временном закрытом каталоге.

Для расширенной изолированной проверки запустить STUDIO_I1=/путь/к/закрытому/каталогу python QA/photos.py с копией чистой формы base.docx. Скрипт создаёт passport.docx, album.docx и combined.docx. Не использовать каталог рабочих документов. Для повторной проверки файла публикаций и мониторинга выполнить node Tests/pdf-library.cjs, python QA/research.py и python QA/monitor.py.

## I.4 · проверка источников на изолированной копии

Из корня запустить `python3 -B QA/pack.py`, `python3 -B Tests/standalone_pack.py`, `node Tests/science-review.cjs`, `python3 -B QA/science-i4.py`, `python3 -B QA/sidebar.py` и `python3 -B QA/status.py`. Браузерные проверки используют Playwright. Расширенная проверка `node Tests/science-review.cjs "$CATALOG" "$LEDGER"` принимает локальный JSON с items из встроенного и управляемого фондов, создаёт TSV связей вне Git. Отдельно выполнить `node Tests/protocols.cjs "$CATALOG"`.

Для снимка I.4 задать STUDIO_QA_COUNT=212, STUDIO_QA_ARTICLES=92 и STUDIO_QA_PROFILE на изолированное восстановление. Запустить бинарный файл с `--test-reference --test-migration --test-i4`. Проверяются локальные PDF, глава EPUB с якорем, HTML и переход от методики. Числа описывают контрольный снимок. Рабочий профиль для тестов не использовать.

## I.5 · дополнительные проверки Preview

В дополнение к общим проверкам запустить в изолированных профилях

```bash
node Tests/review-ledger.cjs
node Tests/review-i5.cjs
node Tests/variants-i5.cjs
python3 -B QA/catalog-i5.py
python3 -B QA/review-i5.py
python3 -B QA/unified.py
python3 -B QA/reviewer.py
python3 -B QA/h2.py
```

Переменная STUDIO_BLANK задаёт путь к чистой форме DOCX для дополнительной проверки экспорта синтетического паспорта. Переменная T при необходимости задаёт локальный каталог результатов вне Git. При проверке корпуса нужен общий items, содержащий и встроенные записи из open-pdf-catalog.js с текстовыми индексами. Отдельный каталог управляемых PDF исключает необходимые встроенные источники.

Для кода 6762a0a локально проверены 30 сценариев Node и 23 браузерных сценария, генерация автономного HTML и Windows x64 ZIP с проверкой компонентов и содержимого. На Mac arm64 проверены чистый профиль WKWebView с восстановлением проекта и фотографий, копия фонда с переходом к Смальте, PDF, EPUB, HTML и связанные материалы. Проверены Word и PDF на синтетическом примере, пять страниц паспорта и одна страница отдельной рецензии. Установку проводить только после проверки данных и архивной сборки согласно разделу об обновлениях.
