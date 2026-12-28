# Physics Alumni Society, Madras Christian College

Website of the Physics Alumni Society (https://mccpas.github.io), designed by Andrew Vijaykumar. Built with [Astro](https://astro.build) and published to GitHub Pages on every push to `main`.

## Turning on the site (once)

In the repository's **Settings > Pages**, set **Source** to **GitHub Actions**. On a free GitHub plan the repository must be public for Pages to work.

## Editing

| To change | Edit |
|---|---|
| Lectures, meets, donors, scholarships, committee | the files in `src/data/` |
| The two articles | `src/content/` |
| Meet date and venue, email, payment link | `src/site.ts` (also `src/pages/meet-2027.astro` and `public/meet-2027.ics`) |
| Photographs | `src/assets/img/` |

## The app (currently off)

The site can be made installable, with pages that work offline. To turn this on, set `APP` to `true` in `app.config.mjs`. The list of saved files is generated on every build.

## Running it locally

```
npm ci
npm run dev
```

`npm run build` then `npm run check` verifies that no internal link is broken.

## The previous site

The Jekyll version is kept in the git history under the tag `before-redesign`.
