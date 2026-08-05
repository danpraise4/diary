# Install Daylogue on your phone

Daylogue is a Progressive Web App (PWA). After you open it in the browser, you can add it to your home screen.

## Android (Chrome)
1. Open the site in Chrome
2. Tap the menu (⋮) → **Install app** or **Add to Home screen**
3. Confirm — Daylogue opens like an app (standalone, no browser chrome)

## iPhone / iPad (Safari)
1. Open the site in **Safari** (required)
2. Tap the Share button
3. Tap **Add to Home Screen**
4. Tap **Add**

## Notes
- Use HTTPS in production (required for install)
- Local testing: `npm run build && npm start`, then open your machine’s LAN URL on the phone
- Icons + manifest + service worker are already wired in the project
