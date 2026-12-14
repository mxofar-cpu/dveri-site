# Сайт «Двери на заказ» с ИИ-рендером

Хостинг: **Cloudflare Pages** (бесплатно). Нейросеть: **Google Gemini** (Nano Banana).

| Папка / файл | Что это |
|---|---|
| `public/index.html` | Сам сайт: примерочная, конструктор двери, рендер, заявка |
| `functions/api/render.js` | Отправляет кадр «комната + эскиз двери» в Gemini и возвращает фотореалистичное фото |
| `functions/api/design.js` | Превращает описание клиента в параметры двери |
| `functions/api/health.js` | Сообщает странице, что ИИ подключён |
| `lib/gemini.js` | Общий код: запросы к Gemini, лимиты, защита |
| `wrangler.toml` | Настройки Cloudflare |

Ключ Gemini хранится **только в настройках Cloudflare**, в коде и в браузере клиента его нет.

## Шаг 1. Ключ Gemini (делается из Армении)
Google не выдаёт ключи в России, а в Армении выдаёт.
1. Человек в Армении (например, брат) заходит на https://aistudio.google.com под своим Google-аккаунтом.
2. **Get API key → Create API key**, копирует ключ и передаёт вам лично (не в общий чат).
3. Для картинок нужно включить оплату: в AI Studio раздел **Billing**, привязать карту.
4. Сразу поставить лимит расходов (бюджет) в Google Cloud Billing, например $10 в месяц.

## Шаг 2. Публикация на Cloudflare Pages
1. Зайдите на https://dash.cloudflare.com/sign-up и зарегистрируйтесь (почта + пароль).
2. Слева **Workers & Pages → Create → Pages → Connect to Git**.
3. Подключите GitHub и выберите репозиторий `dveri-site`.
4. Настройки сборки:
   - Framework preset: **None**
   - Build command: *(оставить пустым)*
   - Build output directory: `public`
5. Ниже **Environment variables → Add**: имя `GEMINI_API_KEY`, значение — ключ, нажмите **Encrypt**.
6. **Save and Deploy**. Через минуту сайт откроется по адресу вида `dveri-site.pages.dev`.
7. Если позже рендер выдаёт ошибку про регион: **Settings → Functions → Placement → Smart**.

Свой домен (например, `.am`) подключается в **Custom domains**.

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

Ошибки Gemini видны в Cloudflare: проект → **Functions → Real-time logs**.

## Запуск на своём компьютере (для разработчика)
Создайте файл `.dev.vars` со строкой `GEMINI_API_KEY=...` и выполните `npm run dev`.
