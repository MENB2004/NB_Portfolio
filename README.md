# Nived B. — Developer portfolio

A React, TypeScript and Vite portfolio with Tailwind, Framer Motion and the original interactive WebGL portrait.

## Run locally

Use Node.js 22.12 or later. The development server, linter and production build use the following commands.

```sh
npm ci
npm run dev
npm run lint
npm run build
```

`npm run preview` previews the built site. For production, build once and run `npm start` on a persistent Node host. The server defaults to `127.0.0.1:4173`. Set `HOST` and `PORT` for your hosting environment.

## Content and media

Edit `src/data/portfolio.ts` to update the profile, project descriptions and status, repositories, demos, individual skills, experience, education and contact information. Skills accept an optional `proficiency` string. Education entries have `qualification`, `institution`, `course` and `graduationYear` fields. Set `startYear` to display a range and `expectedGraduation` for a degree in progress. Provide a real local PDF under `public/` and set `resumePdf` to its public path to display the download link.

Project media live in `public/projects/`. NAAM uses its public Malayalam landing page and Password Mutation Analyzer uses its published entropy/PSI benchmark figure. The other project cards use custom project-specific illustrations. Image-load failures also display an illustration.

The locally hosted Kanit fonts include their SIL Open Font License. The original floating decorations are in `public/decor/`. The portrait and optional expressions use `public/portrait/`.

## Contact and hosting

The form posts to `/api/contact` in development, preview and the included production server. A successful response means the server has written the message to a private inbox. Read messages in `.nived-portfolio/inbox/` under the server account’s home directory. Set `PORTFOLIO_INBOX_DIR` to a persistent directory outside the public site on your host. The separate mail link opens the visitor’s email app.

A static-only deployment needs a contact endpoint. Set `profile.contactEndpoint` to an endpoint that accepts JSON with `name`, `email` and `message`, and returns a 2xx JSON response with `received: true` after delivery. Failed submissions keep the visitor’s message in the form.

Set `PORTFOLIO_SITE_URL` at build time, or `profile.siteUrl`, for an absolute Open Graph image and canonical URL. The build emits `404.html` for hosts that support a custom error document.
