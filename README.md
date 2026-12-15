# VTON Chameleon — мобильное приложение

Expo SDK 58 + React Native (iOS и Android), копия сайта `vtonchameleon-frontend`,
работает с тем же бэкендом. Статус и план — в [PROGRESS.md](PROGRESS.md).

## Запуск

```bash
npm install
npx expo start          # QR-код для Expo Go
```

- API: `EXPO_PUBLIC_API_URL` (по умолчанию `app.json` → `extra.apiUrl` = `https://api.vtonchameleon.com` — сам бэкенд, как у сайта; через `vtonchameleon.com` запросы шли редиректом на `www` и прокси Vercel с лимитом размера загрузки).
- Ссылки на сайт: `EXPO_PUBLIC_WEBSITE_URL` (по умолчанию `https://vtonchameleon.com`).

## Проверки

```bash
npx tsc --noEmit
npx expo export --platform ios --platform android
```

Скриншоты «сайт | приложение»: `node scripts/capture.mjs <url> <dir> <web|app> <route...>`
и `python3 scripts/pair.py <dir> <out>`.
