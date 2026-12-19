# Deploy and install (D3)

**Goal:** the app is served over HTTPS from free GitHub Pages, each member installs it on their phone once, and after that it works with no network.

## Why a host, and why static is enough
- **The PC can't come to Big Sight,** so each phone has to download the app from the internet once. After that it runs offline.
- **iPhones need HTTPS.** Without it, Safari blocks offline mode and location. `*.github.io` is HTTPS.
- **Everything dynamic runs on the phone.** That covers the map, list, ticks, GPS, route and 3D. The host only hands out files, so GitHub Pages is enough.
- **The one exception is P4 live group tracking,** which needs a small relay server somewhere else (D8).

## What's public (D4)
- **Public, on purpose:** the repo and the site, meaning the code, docs, venue shapes, C109 facts and the research candidate list.
- **Never public:**
  - The Comiket/Big Sight map PDFs used as tracing references. They're third-party artwork; our traced coordinates are fine to publish.
  - Each member's picks, ticks and location. These stay on the phone.

## One-time setup (owner, about 5 minutes, at P1.9)
1. **Commit identity, before the first push.** Your commit email becomes public. To hide it, use GitHub's noreply address (GitHub → Settings → Emails → "Keep my email addresses private"; copy the `…@users.noreply.github.com` address), then run:
   ```
   git config user.email "<id>+<user>@users.noreply.github.com"
   ```
   Existing local commits can be re-authored before pushing.
2. **Create the repo.** On GitHub, create a new **public** repo (e.g. `comiket`) with no README, then push:
   ```
   git remote add origin https://github.com/<user>/<repo>.git
   git push -u origin main
   ```
3. **Turn on Pages.** In the repo, go to **Settings → Pages → Build and deployment → Source: "GitHub Actions"**.
4. **Add the workflow.** P1.9 adds `.github/workflows/deploy.yml`. In outline:
   - **Trigger:** push to `main`, plus a manual run.
   - **Build steps:** `actions/checkout`, then `actions/setup-node` (Node 20), then `npm ci` and `npm run build` in `web/`, with `BASE_PATH=/<repo>/`.
   - **Publish:** `actions/upload-pages-artifact` (path `web/dist`), then `actions/deploy-pages`.
   - **Permissions:** `pages: write`, `id-token: write`.
5. **Get the URL.** After the first green run, the site is at `https://<user>.github.io/<repo>/`.

**Re-deploying:** just `git push`. Phones see an "Update available" banner and never reload by themselves (ARCHITECTURE → Offline and update model).

**Limits:** free Pages sites have a 1 GB size limit and a soft 100 GB/month bandwidth limit. Our build is a few MB, so this is irrelevant.

## Installing on each phone (every member, at home on Wi-Fi, by 12/28)
**iPhone (it must be Safari):**
1. Open the URL.
2. Tap Share, then **Add to Home Screen**, then Add.
3. Open the app **from the home screen icon** (not Safari).
4. Work through the Settings install checklist:
   - Tap **Load C109 Day 3 candidates**, then ☆ the ones you want into My list.
   - Allow location ("While Using").

**Android (Chrome):** open the URL, then choose ⋮ → **Install app**. The remaining steps are the same.

**Offline test (do it before the event):** turn on airplane mode, force-close the app and reopen it. The map, list and your ticks must all still be there.

## LAN testing during development (not for event day)
`npm run dev` serves `https://<PC-LAN-IP>:5173` with a self-signed certificate. On the iPhone, open it on the same Wi-Fi and accept the warning. That's enough to test the UI and location while coding.

## Fallback hosts
The app has no backend, so any static HTTPS host works. Options: Cloudflare Workers static assets / Pages (free; a good pick if P4 ends up on Cloudflare Durable Objects), Netlify or Vercel. Only the base path and the deploy step change.
