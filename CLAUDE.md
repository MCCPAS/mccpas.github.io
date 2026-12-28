# CLAUDE.md

Website of the Physics Alumni Society, Madras Christian College (https://mccpas.github.io).
Static site built with Astro; `.github/workflows/deploy.yml` builds and publishes it on every push to `main`.

- `npm ci`, `npm run dev`; `npm run build` then `npm run check` (internal links).
- Facts live in `src/data/*.json` (lectures, meets, donors, scholarships, committee) and `src/site.ts` (meet, email, payment link). Totals on the pages are calculated from them.
- The meet date is also in `public/meet-2027.ics` and `src/pages/meet-2027.astro`.
- `app.config.mjs`: `APP` switches the installable/offline version on or off.
- Pages are served as `/about.html` and `/about`; keep the file names, since old links use them.
- The previous Jekyll site is at the tag `before-redesign`.
