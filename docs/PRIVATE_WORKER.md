# Put The Peculiar Casebook on both iPads

The game is designed to run at one stable HTTPS address. The repository stores the game code. Cloudflare Workers serves the game and checks a family code before it sends any game files. The children do not need accounts.

## One-time setup for a parent

1. Sign in to the [Cloudflare dashboard](https://dash.cloudflare.com/). In **Workers & Pages** choose **Create application** and import an existing GitHub repository for a **Worker**.
2. Connect **Awgregg84/peculiar-casebook**. If GitHub asks what Cloudflare can read, select only this repository. Use the existing repository and its **main** branch.
3. Review the settings below, then deploy. Wrangler runs the checks and builds the game automatically. A fresh deployment stays locked until the secret is present. A setup page with HTTP 503 is expected at this point.
4. In the Worker's **Settings → Variables and Secrets**, add a **Secret** named `FAMILY_CODE`. Use a new random password from your password manager, ideally 20 or more letters and digits. It must be 16–128 characters. Save and deploy the change. Keep it out of GitHub, build variables, chat and URLs.
5. Use the Worker's own HTTPS address. Open it in a fresh private window and check that the sign-in page appears. Follow **Install on an iPad** to show the QR code. It contains only the game's home address.

| Cloudflare setting | Value |
| --- | --- |
| Worker name | `peculiar-casebook` |
| Production branch | `main` |
| Root directory | Repository root |
| Install dependencies | Cloudflare’s default npm installation with dev dependencies |
| Node version | 24, as specified in `.nvmrc` |
| Build command | Leave empty. If a command is required, use `npm run test:release` |
| Deploy command | `npx wrangler deploy` |
| Automatic production builds | Enabled for pushes to `main` |
| Non-production branch builds | Off |

Use the Worker entry point in `wrangler.jsonc`. A site serving the bare `dist` folder would bypass the family code. Keep GitHub Pages disabled. The gate runs before **every** game asset, including JavaScript and offline files. The public installation page is at `/install`. It can show a QR code on a laptop or a second device.

## On each iPad

1. Connect to Wi-Fi. Scan the QR code with Camera and open the game in Safari. Enter the family code yourself.
2. Tap **Share → Add to Home Screen**. Turn on **Open as Web App** if shown and tap **Add**.
3. Launch **Casebook** from the Home Screen while online. Enter the code again if asked. Choose the correct detective on each iPad.
4. Open **Installation and settings** in the top right. Wait for **Ready for offline play**. Switch Wi-Fi off, close the app and test reopening it. Turn Wi-Fi back on for future updates.

If Screen Time restricts sites, allow the exact game address. Local saves and drawings belong to that iPad and installation. Keep the same host and Home Screen icon. Changing domains or clearing website data can separate the game from earlier saves. Progress from a temporary preview has its own storage.

## Future releases

When connected, Cloudflare Workers Builds deploys changes pushed to `main` after the checks pass. Each iPad checks for updates when it opens the game online. Close and reopen the app if a previous version is still on screen. A failed download keeps the previous complete cache. The game uses the existing per-detective save keys.

To change the code, replace the `FAMILY_CODE` secret and redeploy. Use `/unlock` to reauthorize a device for new downloads. An existing offline copy can still be played. Clearing website data also deletes local saves and drawings. The device cookie lasts up to a year and may be removed sooner by the browser.
