# Сайт «Двери на заказ» с ИИ-рендером

Хостинг: **Cloudflare Workers** (бесплатно). Нейросеть: **Google Gemini** (Nano Banana).

| Папка / файл | Что это |
|---|---|
| `public/index.html` | Сам сайт: примерочная, конструктор двери, рендер, заявка |
| `src/worker.js` | Сервер: отдаёт сайт и обрабатывает `/api/render`, `/api/design`, `/api/health` |
| `lib/gemini.js` | Запросы к Gemini, лимиты, защита |
| `wrangler.jsonc` | Настройки Cloudflare |

Ключ Gemini хранится **только в настройках Cloudflare**, в коде и в браузере клиента его нет.

## Шаг 1. Ключ Gemini (делается из Армении)
Google не выдаёт ключи в России, а в Армении выдаёт.
1. Человек в Армении (например, брат) заходит на https://aistudio.google.com под своим Google-аккаунтом.
2. **Get API key → Create API key**, копирует ключ и передаёт вам лично (не в общий чат).
3. Для картинок нужно включить оплату: в AI Studio раздел **Billing**, привязать карту.
4. Сразу поставить лимит расходов (бюджет) в Google Cloud Billing, например $10 в месяц.

## Шаг 2. Публикация на Cloudflare
1. https://dash.cloudflare.com → **Workers & Pages → Create → Import a repository** → GitHub → `dveri-site`.
2. Build command — пусто, Deploy command — `npx wrangler deploy`, Root directory — `/`. **Deploy**.
3. Ключ: проект → **Settings → Variables and Secrets → Add** → тип **Secret**, имя `GEMINI_API_KEY`, значение — ключ → **Deploy**.
4. Адрес сайта — на вкладке **Overview** (вида `dveri-site.<ваше-имя>.workers.dev`). Свой домен — вкладка **Domains**.

## Шаг 3. Контакты
В `public/index.html` в начале скрипта впишите номер WhatsApp мастера:
```js
const WA_NUMBER='';   // без «+», например 37491123456
```
И замените название «Массив», телефон и адрес в шапке и подвале.

## Необязательные переменные
| Переменная | По умолчанию | Зачем |
|---|---|---|
| `RENDERS_PER_HOUR` | 10 | Рендеров в час с одного адреса |
| `DESIGNS_PER_HOUR` | 40 | Подборов по описанию в час с одного адреса |
| `ALLOWED_ORIGIN` | (пусто) | Адрес сайта, например `https://dveri.am`; запросы с других сайтов отклоняются |
| `GEMINI_IMAGE_MODEL` | `gemini-nano-banana-2.1` | Модель для фото |
| `GEMINI_LEGACY_IMAGE_MODEL` | `gemini-2.5-flash-image` | Запасная модель |
| `GEMINI_TEXT_MODEL` | `gemini-2.5-flash` | Модель для подбора по описанию |

Ошибки Gemini видны в Cloudflare: проект → **Observability → Logs**.

## Запуск на своём компьютере (для разработчика)
Создайте файл `.dev.vars` со строкой `GEMINI_API_KEY=...` и выполните `npm run dev`.
