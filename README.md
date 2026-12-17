# Tudustech website

Personal site for **Tudustech** — apps, tools and open-source projects. Built as a static Material You 3 (Material Design 3) site with plain HTML, CSS and JavaScript, and published with GitHub Pages.

## Highlights

- **Material You 3**: four generated colour tones (violet, teal, rose, amber), light and dark themes, tonal surfaces, large expressive shapes and Material-style motion.
- **Wavy progress sidebar**: a fixed desktop sidebar with a liquid, scrolling wave meter and animated progress rail. On mobile, the progress meter moves into the top bar.
- **Chips as buttons**: pill-shaped buttons that morph into rounded squares on hover or focus.
- **Inline SVG art**: no image dependencies for visuals; app previews, icons, waves and blobs are all SVG.
- **Custom 404**: `404.html` with an animated liquid "0" and layered waves.
- **GitHub auto sync**: the profile card (avatar, name, bio, repos, stars, followers) and the repository grid load live from the public GitHub API. If the API is rate limited, the page falls back to the committed snapshot in `data/github.json`.
- **Scheduled snapshot**: `.github/workflows/sync-github.yml` runs `scripts/sync-github.mjs` daily (and on manual trigger or workflow change) to refresh `data/github.json` and `assets/github-avatar.jpg`.
- **Discord presence**: the contact card still uses Lanyard for live Discord status, with a graceful fallback.

## Structure

```
index.html                  Home page
apps/classdeck.html         ClassDeck detail page
apps/wallet.html            Wallet detail page
404.html                    Custom not-found page
assets/tokens.css           Generated Material 3 colour tokens (SchemeVibrant)
assets/styles.css           Layout, components, animation, responsive rules
assets/theme.js             Pre-paint theme + tone restoration
assets/app.js               Theme switch, ripples, reveal, progress, GitHub + Discord sync
assets/github-avatar.jpg    Last synced GitHub profile picture
assets/favicon.svg          Star mark favicon
data/github.json            Last synced GitHub profile, stats and repositories
scripts/sync-github.mjs     Snapshot + avatar refresher
.github/workflows/          Daily sync workflow
```

## Local preview

```bash
python3 -m http.server 4173
# open http://127.0.0.1:4173/
```

The site uses relative asset paths on normal pages, so it also works from a subfolder. `404.html` uses `/website/...` paths because GitHub Pages serves it from any URL depth on the project site (`https://tudustech-hub.github.io/website/`).

## Sync GitHub data locally

```bash
node scripts/sync-github.mjs
```

No dependencies are needed (Node 20+). Set `GITHUB_TOKEN` to avoid the unauthenticated API limit when running locally. The workflow uses the built-in `GITHUB_TOKEN` with `contents: write`.

## GitHub Pages

Publishing source: `main` branch, root folder. `.nojekyll` keeps the static files untouched.
