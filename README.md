# POGO PLANET – Website

The official website for **POGO PLANET**, served by GitHub Pages:
https://jonizibl.github.io/pogoplanet-Website/

Plain HTML, CSS and JavaScript. No build step, no frameworks, no cookies, no trackers.
Every page is bilingual (English / German).

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: living main menu, playable mini level, worlds, modes, hat machine, live podium, news |
| `src/pages/leaderboards.html` | Live leaderboards for every level and endless run, player search, player profiles |
| `src/pages/news.html` | Devlog, rendered from `src/scripts/news-data.js` |
| `src/pages/legal.html` | Impressum (`#imprint`) and privacy policy (`#privacy`) – linked from the app |
| `src/pages/delete-account.html` | Account deletion guide – linked from the app and Google Play |

The app links to `legal.html` and `delete-account.html` by URL: keep those paths.

## Code

- `src/styles/site.css` – shared design tokens and components; `home.css`, `leaderboards.css`, `pages.css` per page
- `src/scripts/site.js` – header, menu, EN/DE switch (`data-lang` / `data-en` / `data-de`), `window.PP` helpers
- `src/scripts/pogo.js` – draws the pogo player rig with any hat and stick (`window.Pogo`)
- `src/scripts/hero.js`, `playground.js`, `home.js` – home page
- `src/scripts/lb-api.js` – read-only Firebase REST access for leaderboards (`window.LB`)
- `src/scripts/leaderboards.js`, `news.js`, `pages.js` – sub-pages

## Assets

`src/assets/game/` is exported from the Unity project (WebP): deco packs, hats, sticks, Skaboos,
level previews, world art, UI. `src/assets/game/meta.json` holds the hat rarities.

## Adding a news post

Add an entry at the top of `window.PP_NEWS` in `src/scripts/news-data.js` (EN + DE).
The home page shows the newest three automatically.

## Releasing changes

Bump the `?v=` number on the CSS/JS includes in every HTML file so browsers load the new files.

## Run locally

```
python -m http.server 8642
```
then open http://localhost:8642/
