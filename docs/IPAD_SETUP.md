# Install The Peculiar Casebook with GitHub Pages

The public edition works like Declan Craft. It opens in Safari and installs as a web app on each iPad. There is no family code, Cloudflare setup or login for players. Only a user or integration with repository write access can update this copy of the game.

## Switch on hosting once

1. Open [the repository’s Pages settings](https://github.com/Awgregg84/peculiar-casebook/settings/pages) as the owner.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select **gh-pages** and **/ (root)**, then **Save**. Keep HTTPS enabled. This branch contains the game, icons and QR guide. The source and development notes stay on **main**.
4. Wait for GitHub to report a successful deployment. The [game](https://awgregg84.github.io/peculiar-casebook/) and [QR guide](https://awgregg84.github.io/peculiar-casebook/install/) work once Pages is live.

A private repository needs a GitHub plan that supports Pages for private repositories. GitHub Free supports Pages from a public repository. Changing this repository’s visibility to public also exposes the source, history and design notes. If you want to keep those files private, a separate public repository with only the built game is an option.

## Install on each iPad

1. Open the QR guide on another screen and scan it using the iPad Camera, or open the game address directly in Safari on Wi-Fi.
2. Tap **Share → Add to Home Screen**. Keep **Open as Web App** on if shown and tap **Add**.
3. Launch **Casebook** from the new icon on Wi-Fi. Choose the detective for this iPad.
4. Tap the settings icon in the top right. Wait for **Ready for offline play**. Try closing and reopening the game with Wi-Fi off, then turn it back on for updates.

The two detectives are built into the game. Saves and drawings stay in local storage on each device. A previous preview or a different hostname has separate storage. Keep the same address and Home Screen icon. Clearing website data can erase local saves.

## Updates

The Pages branch is independent of the source branch. After testing changes on main, a maintainer can run the following from the source checkout with Node 24 and Chromium available.

```sh
npm ci
npm run publish:pages
```

The publish command builds the public edition, checks it under the project path, and pushes a fast-forward update to the dedicated branch. GitHub Pages publishes from that branch automatically when enabled. A push to main alone does not update the live game. Keep repository write access limited to the owner. Public visitors can play or copy downloaded files. They cannot change the hosted game.

For a separate version with password-protected downloads, see [the optional Worker configuration](PRIVATE_WORKER.md).
