# Meet Me at Midnight

An interactive celestial experience inspired by Taylor Swift's twelve musical eras.

The current landing page is a temporary placeholder. It uses React, TypeScript, Vite, and GSAP.

## Local development

Use Node.js 26, which matches the deployment workflow.

    npm ci
    npm run dev

Open [the local app](http://localhost:5173/meet-me-at-midnight/). Run `npm run build` to type-check the app and generate the static site in `dist/`.

## Deployment

Push to `main` to build and deploy the app through GitHub Actions. Vite uses `/meet-me-at-midnight/` as its base path for [the live site](https://arusheethakur.github.io/meet-me-at-midnight/).
