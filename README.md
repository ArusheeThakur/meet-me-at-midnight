# Time (Taylor's Version)

Time (Taylor's Version) is an unofficial interactive art project inspired by Taylor Swift’s twelve musical eras. The astronomical clock opens at hour I with Taylor Swift (2006). Drag the hand, select a Roman numeral, or use the arrow keys when a numeral has focus.

## Local development

Use Node.js 26, which matches the deployment workflow.

    npm ci
    npm run dev

Open [the local experience](http://localhost:5173/meet-me-at-midnight/). Run `npm run build` to type-check the app and generate the static site in `dist/`.

Era metadata lives in `src/data/eras.ts`. The supplied illustrations are in `public/assets/eras/`, and `src/data/eraArtwork.ts` controls their placement, responsive framing, depth, and motion. The clock hand’s angle drives each entrance, departure, and lighting handoff. GSAP handles the skippable opening, direct selections, and the mechanical settling motion. One shared WebGL renderer draws the live materials for all twelve eras. Canvas and painterly fallbacks support browsers without WebGL and visitors who prefer reduced motion. The typefaces are served with the project.

## Deployment

Push to `main` to build and deploy through GitHub Actions. Vite uses `/meet-me-at-midnight/` as its base path for [the GitHub Pages site](https://arusheethakur.github.io/meet-me-at-midnight/).

The [social preview](https://arusheethakur.github.io/meet-me-at-midnight/assets/time-social.jpg) shows the Midnights environment.
