# Deploying Day Five

Devin must not deploy this project. These are the exact steps for Riyansh.

## 1. Prepare the code

1. Open the final pull request in GitHub.
2. Confirm the checks/tests shown in `docs/PROGRESS.md` are the ones you trust.
3. Merge the PR into `main`.
4. Confirm these files exist in `main`:
   - `static/index.html`
   - `static/sw.js`
   - `api/ukhsa.js`
   - `vercel.json`

No build command, install command, environment variable, or secret is required.

## 2. Deploy the primary static app on Vercel

1. Go to <https://vercel.com/> and sign in.
2. Click **Add New…** → **Project**.
3. Import `Riyu-D1/cold-snap-helper`.
4. If Vercel asks for settings, use:
   - **Framework preset:** Other
   - **Root directory:** repository root (do not choose `static`)
   - **Build command:** leave empty
   - **Output directory:** leave empty
   - **Install command:** leave empty or the default
5. Click **Deploy**.
6. Wait for the deployment to finish, then open the production URL.

`vercel.json` rewrites the root URL to `static/index.html` and root-relative `/js/*`, `/styles.css`, and `/sw.js` requests into `static/`. `/static/*` files also remain directly available.

## 3. Verify the routes while logged out

Open an incognito/private window and check each URL on the production domain:

| URL | Expected |
|---|---|
| `/` | 200; the Day Five street appears |
| `/static/index.html` | 200; same app |
| `/static/js/ui/dayfive.js` | 200; JavaScript module text |
| `/static/js/data/dec2022-archive.js` | 200; bundled replay data |
| `/static/js/data/warm-spaces.js` | 200; bundled warm-space extract |
| `/api/ukhsa` | 200; JSON, either alert data or a labelled unavailable/empty state |

Do not worry if `/api/ukhsa` says unavailable: the core app does not depend on it. It must never become a blank page or block the simulation.

## 4. Phone verification

On a phone-sized browser, with no login:

1. Open the production URL once while online.
2. Confirm the street and Mrs A are visible immediately.
3. Scroll to the plan and press **Run 1,000 simulations**.
4. Confirm the paired stop-at-thaw vs continue-to-Day-Five result appears.
5. Scrub to Day Five and confirm the canvas text summary changes.
6. Open the weakest-link suggestion, apply it, and confirm a delta appears.
7. Open the December 2022 replay and confirm it runs from bundled data.
8. Press **Print fridge calendar** or use the browser print preview; it should be one A4 page.
9. After the first online load, turn on airplane mode and reload. The app shell and bundled offline journey should still load.
10. Turn airplane mode off before trying optional live postcode mode.

## 5. Optional live postcode verification

1. Enter `EN4 8TN` and press **Use live weather**.
2. Weather should be labelled **LIVE**. The forecast is fetched directly by the browser from postcodes.io and Open-Meteo.
3. UKHSA context should either show the parsed regional alert or an honest unavailable/out-of-coverage message with the official link.
4. Warm spaces should either appear or say the optional panel is unavailable.
5. Try a Scottish postcode such as `IV2 3BW`: the UI must say England-only coverage, never “no alert”.
6. Try malformed input: the error should be plain English and the bundled path should remain usable.

## 6. Optional proxy configuration

Default `static/js/config.js` is:

```js
globalThis.DAYFIVE_API_BASE = "";
```

Leave it empty for the normal Vercel deployment: `/api/ukhsa` is same-origin. If you later host the API somewhere else, edit that one string to the proxy origin, commit, and redeploy. Do not put secrets in this file; there are no secrets.

## 7. Optional Render mirror

`render.yaml` describes a static Render mirror using `static` as the publish directory. To use it:

1. In Render, choose **New** → **Blueprint**.
2. Connect the repository.
3. Review the blueprint and deploy it.
4. Verify `/index.html` and the offline path on the Render URL.

The Render mirror is static only: it does not provide `/api/ukhsa`, so the UKHSA card will show its labelled fallback there. The core product is unaffected. If you later put the optional proxy on a Render free web service, expect free-tier spin-down/cold start; the first optional UKHSA request may be slow or unavailable. Do not make the core app depend on it.

## 8. Rollback

In Vercel:

1. Open the project.
2. Go to **Deployments**.
3. Find the last known-good deployment.
4. Open its menu and choose **Promote to Production**.
5. Re-test `/` in an incognito window.

If the primary deployment fails shortly before judging, deploy/verify the Render mirror and replace the submission app link with that URL. Say in the submission notes that the optional UKHSA proxy is unavailable on the mirror.

## 9. Pre-judging check routine

Run this the morning before submission:

```sh
PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH" node --test tests-js/
PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH" node tools/ui-smoke.mjs
PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH" node tools/check-claims.mjs
PATH="$HOME/.nvm/versions/node/v22.24.0/bin:$PATH" node tools/failure-drills.mjs
```

Then, on the deployed URL and a phone:

- bundled street appears in under a second on a normal connection;
- full keyboard path reaches the plan controls and run button;
- offline reload works after one online visit;
- print preview is one page;
- no console errors appear on the judging path;
- every number on screen carries SAMPLE/MODELLED/LIVE/OFFICIAL context.

If anything fails, use the bundled offline path in the demo. Do not improvise live-data claims.
