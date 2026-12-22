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

## Екрани онбордингу

| Код | Файл | Адреса |
|---|---|---|
| ON-01 Мова | `src/screens/Language.tsx` | перший запуск |
| ON-02 Поїздка | `src/screens/TripForm.tsx` | `#new`, `#edit-<trip>` |
| ON-03 Чернетка плану | `src/screens/DraftPlan.tsx` | `#draft-<trip>` |
| ON-04 Реєстрація | `src/screens/SignUp.tsx` | `#signup-<trip>` |
| ON-05 Ваш стиль | `src/screens/Style.tsx` | `#style-<trip>` |
| ON-06 Імпорт бронювань | `src/screens/Bookings.tsx` | `#bookings-<trip>` |
| ON-06a Перевірка імпорту | `src/screens/Review.tsx` | `#review-<trip>` |
| ON-07 Запрошення друзів | `src/screens/Friends.tsx` | `#friends-<trip>` |
| ON-08 Підсумок поїздки | `src/screens/Join.tsx` | `#join-<код>` |

## Тимчасові замінники

Бекенд, AI-сервіс, вхід і доступ до пошти ще не обрано, тому їх замінюють локальні модулі.

| Що | Зараз | Де замінити |
|---|---|---|
| AI-чернетка | правила й короткий перелік відомих місць | `src/services/draft.ts` |
| Розпізнавання тексту поїздки | регулярні вирази | `src/lib/parseTrip.ts` |
| Вхід | ім'я та пошта в цьому браузері, без пароля й перевірки | `src/screens/SignUp.tsx` |
| Імпорт із пошти | вставлений текст листа або вигадані приклади | `src/services/bookings.ts` |
| База даних | `localStorage` | `src/store.tsx` |
| Запрошення | копія поїздки всередині посилання, без синхронізації | `src/lib/invite.ts` |

Кольори, радіуси й тіні в `src/styles/tokens.css` взято з Goira Design System 2.0 у Figma.
