# Nived B. — Developer portfolio

A five-chapter React, TypeScript and Vite portfolio with Framer Motion, a connected skill map and the original interactive portrait.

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

The nine case studies use local media in `public/projects/`. Web projects show their public interfaces or a rendered repository build or template. Password Mutation Analyzer uses its published benchmark figure. SchoolBus and Smart Resume AI pair official app artwork with source excerpts pinned to a commit. The two-row project film links to individual case studies. Chapter 03 has a sticky stack and a compact grid, with a second project view in each case study.

The locally hosted Kanit fonts include their SIL Open Font License. The original floating decorations are in `public/decor/`. Chapter 01 uses the unchanged transparent portrait from `public/portrait/rest.png`. The artwork inventory and registration guide are in `public/portrait/README.md`.

## Contact and hosting

The form posts to `/api/contact` in development, preview and the included production server. A successful response means the server has written the message to a private inbox. Read messages in `.nived-portfolio/inbox/` under the server account’s home directory. Set `PORTFOLIO_INBOX_DIR` to a persistent directory outside the public site on your host. The separate mail link opens the visitor’s email app.

The GitHub profile and contribution calendar use `/api/github` on the included Node server and Vercel. The endpoint reads GitHub’s public profile and calendar with Edge CDN caching (`s-maxage`), plus optional GraphQL access when the server has a `GITHUB_TOKEN`.

For Vercel deployments, `api/contact.js` provides `/api/contact` serverless delivery when one of `RESEND_API_KEY`, `WEB3FORMS_ACCESS_KEY`, or `CONTACT_WEBHOOK_URL` is configured (see `.env.example`). Alternatively, set `profile.contactEndpoint` to an external endpoint that accepts JSON with `name`, `email` and `message`, and returns a 2xx JSON response with `received: true` after delivery. Failed submissions keep the visitor’s message in the form.

Set `PORTFOLIO_SITE_URL` at build time, or `profile.siteUrl`, for an absolute Open Graph image and canonical URL. The build emits `404.html` for hosts that support a custom error document.
