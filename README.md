# Goira

Групове планування подорожей з AI-асистентом. Десктопний веб, світла тема, English і українська.

## Запуск

Потрібен Node.js 22 або новіший.

```bash
npm install
npm run dev      # локальна розробка
npm test         # тести
npm run build    # перевірка типів і збірка в dist/
npx vite build --mode preview   # один HTML-файл у dist-preview/
```

Застосунок відкриється на `http://localhost:3000`.

## Supabase

1. Виконайте [`supabase/migrations/20261222143000_onboarding.sql`](supabase/migrations/20261222143000_onboarding.sql) у SQL Editor проєкту Supabase. Один раз.
2. Скопіюйте `.env.example` у `.env.local` і впишіть адресу проєкту та publishable key.

Без `.env.local` усе працює, але дані лишаються тільки в браузері.

- **Вхід:** лише через Google. Провайдер Google має бути ввімкнений у Supabase (Authentication, Sign In / Providers), а адреса застосунку додана в URL Configuration.
- **Збереження:** браузер тримає робочу копію, а на сервер ідуть лише зміни (`src/store.tsx`, `src/services/cloud.ts`). Правки друзів підтягуються, коли людина повертається на вкладку. Якщо двоє одночасно змінять план, лишиться пізніша версія.
- **Доступ:** поїздку бачать і редагують її учасники. Код запрошення бачить лише творець. Бронювання й відвідані місця бачить лише той, хто їх додав. Перевірка правил: `supabase/access.test.sql`.

## Архітектура й навігація

Розділи, адреси й стан кожного описані в [`docs/information-architecture.md`](docs/information-architecture.md). Змінюється функціонал — у тому самому pull request змінюється й цей файл.

| Розділ | Файл | Адреса |
|---|---|---|
| Меню й шапка | `src/components/Layout.tsx` | |
| Головна | `src/screens/Home.tsx` | `#` |
| Натхнення | `src/screens/Inspiration.tsx`, `GuidePage.tsx` | `#inspiration`, `#guide-<id>` |
| Поїздки | `src/screens/Trips.tsx`, `TripSpace.tsx` | `#trips`, `#trip-<trip>` |
| Пошук | `src/screens/SearchPage.tsx` | `#search`, `#search-<слова>` |
| AI-помічник, Збережене, Сповіщення | `src/screens/Planned.tsx` | `#assistant`, `#saved`, `#notifications` |
| Профіль | `src/screens/Profile.tsx` | `#profile` |

## Екрани онбордингу

Мову перемикають у шапці, окремого кроку для неї немає.

| Код | Файл | Адреса |
|---|---|---|
| ON-02 Поїздка | `src/screens/TripForm.tsx` | `#new`, `#new-<опис>`, `#edit-<trip>` |
| ON-03 Чернетка плану | `src/screens/DraftPlan.tsx` | `#draft-<trip>` |
| ON-04 Реєстрація | `src/screens/SignUp.tsx` | `#signup-<trip>` |
| Вхід без поїздки | `src/screens/SignUp.tsx` | `#signin` |
| ON-05 Ваш стиль | `src/screens/Style.tsx` | `#style-<trip>`, `#style` |
| ON-06 Імпорт бронювань | `src/screens/Bookings.tsx` | `#bookings-<trip>` |
| ON-06a Перевірка імпорту | `src/screens/Review.tsx` | `#review-<trip>` |
| ON-07 Запрошення друзів | `src/screens/Friends.tsx` | `#friends-<trip>` |
| ON-08 Підсумок поїздки | `src/screens/Join.tsx` | `#join-<код>` |

## Тимчасові замінники

| Що | Зараз | Де замінити |
|---|---|---|
| AI-чернетка | правила й короткий перелік відомих місць | `src/services/draft.ts` |
| Розпізнавання тексту поїздки | регулярні вирази | `src/lib/parseTrip.ts` |
| Гайди й пошук | той самий перелік місць | `src/lib/guides.ts` |
| Імпорт із пошти | вставлений текст листа або вигадані приклади | `src/services/bookings.ts` |

## Стиль

- `src/styles/tokens.css` — палітра, семантичні кольори, відступи (сітка 4 px), радіуси й тіні. У решті CSS використовуйте лише семантичні токени.
- Фон сторінок — теплий майже білий (`--surface-page`), картки й меню світліші (`--surface`). Теракотовий — для головної кнопки, посилань і акцентів, темно-зелений (`--surface-dark`) — для тексту і кнопки «Створити поїздку», пісочний — для вибраного стану й позначок. На пісочному тлі теракотовий текст темніший: `--link-on-tint`.
- Заголовки — DM Serif Display, текст — DM Sans. У них немає кирилиці, тому українські літери беруться з Playfair Display і Onest: порядок шрифтів у `--font-serif` і `--font-sans` важливий. Курсив у заголовках буває лише англійською: кириличний курсив виглядає як інший шрифт.
- Фото місць лежать у `src/assets/photos`, автори й посилання — у `src/lib/photos.ts`. Усі фото з Flickr через Open Images, ліцензія [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/): вона вимагає вказати автора, тому список «Автори фото» має бути на кожній сторінці, де є фото. Ми їх обрізали й зменшили, а на великому фото Амальфі освітлили й потеплили світлі місця. Якщо фото місця немає, замість нього сіра плитка.
- Великі фото головної лежать у `src/assets/photos/banner` (`BANNER_PHOTOS`). Затемнення на них немає: білий текст лежить прямо на фото, тому ліва половина має бути спокійною й темною. На вузьких екранах і на інших сторінках текст стоїть під фото.
- `src/styles/contrast.test.ts` перевіряє пари кольорів: 4.5:1 для тексту, 3:1 для меж полів, фокуса й графіка (WCAG 2.2 AA). Нову пару додавайте в тест.
- Пунктир означає пропозицію, суцільна рамка — погоджене.
- Токени й компоненти збігаються з Goira Design System 2.0 у Figma. Змінюєте тут — змінюйте й там.
