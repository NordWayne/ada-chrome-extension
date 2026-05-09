# Ada Audit Extension

Расширение Chrome (MV3) для автоматической проверки доступности (a11y) текущей страницы.

## Архитектура content-script

Скрипты подключаются в строгом порядке (см. `manifest.json`):

- `bootstrap.js` — корневой объект `ADA`
- `constants.js` — штрафы за severity, селекторы, карта WCAG-категорий (POUR) для правил
- `state.js` — состояние сессии (отчёт, подсветка, карта элемент → замечания)
- `dom-utils.js` — DOM-хелперы (селектор для отчёта, подписи полей, skip-link)
- `color-utils.js` — разбор цветов, эффективный фон, контраст
- `audit-engine.js` — фабрика контекста аудита, агрегация отчёта (`bySeverity`, `byCategory`, score)
- `audit-rules.js` — набор правил (каждое правило — отдельная функция в `ADA.ruleRunners`)
- `highlight-manager.js` — подсветка элементов на странице
- `inspector-panel.js` — панель по клику в режиме подсветки (Shadow DOM)
- `message-router.js` — `chrome.runtime.onMessage`

## Функциональность

- Правила: `lang`, `title`, charset, viewport и блокировка масштаба, изображения, подписи полей и placeholder, кнопки и ссылки, заголовки (порядок, h1), дубликаты `id`, `iframe`/`object`, `canvas`/`svg`, субтитры у `video`, `aria-hidden` на фокусируемых, размер цели, `tabindex > 0`, `main`, эвристика skip-link, `fieldset`/`legend`, структура списков, заголовки таблиц, `autocomplete` для email/password, контраст текста.
- Каждое замечание содержит категорию WCAG: `perceivable`, `operable`, `understandable`, `robust`.
- Popup: фильтры по важности и категории, поиск по тексту, сводка по POUR, экспорт JSON/CSV с полем `category`.

## Установка

1. `chrome://extensions` → режим разработчика → «Загрузить распакованное расширение».
2. Папка проекта: `h:\Web Projects\practicum maga\diplom ada app`

## Запуск в Firefox

В проект добавлен отдельный манифест: `manifest.firefox.json`.

1. Перед загрузкой во Firefox скопируйте его поверх основного:
   - `Copy-Item ".\manifest.firefox.json" ".\manifest.json" -Force`
2. Откройте `about:debugging#/runtime/this-firefox`.
3. Нажмите `Load Temporary Add-on`.
4. Выберите `manifest.json` из папки проекта.

## Ограничения

- Контраст и фон — эвристика по CSS (не учитывает фоновые изображения и все слои).
- Страницы `chrome://` недоступны для content-script.
