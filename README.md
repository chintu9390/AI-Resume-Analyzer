# ResumeIQ — AI-Powered Resume Analyzer & Career Recommendation System

A zero-build static web application. It runs in the browser and can be hosted on Cloudflare Pages.

## Features

- Resume parsing and skill extraction in the browser
- ATS readiness audit and job-description matching
- Skill-gap analysis, career recommendations and learning roadmaps
- Resume-based interview practice
- Optional Gemini/OpenAI enhancement using a user-provided API key

## Run locally

Open `index.html` in a modern browser, or run the included Windows helper:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-server.ps1
```

## Deploy to Cloudflare Pages with GitHub

1. Push this folder's contents to the root of a GitHub repository.
2. In Cloudflare Dashboard, open **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select the GitHub repository.
4. Choose **None** for the framework preset.
5. Leave the build command empty.
6. Set the build output directory to `.` (the repository root).
7. Deploy. Cloudflare will provide a `*.pages.dev` URL and subsequent pushes to the production branch will redeploy it.

No build step or backend is required for the current version.

## Privacy and API-key notes — read before publishing

- Resume parsing and the built-in analysis run locally in the visitor's browser; this static site does not upload resumes to your own server.
- The optional AI enhancement sends the relevant resume text and job-description excerpts directly from the visitor's browser to the selected provider (Google Gemini or OpenAI).
- The optional provider API key is stored in that visitor's browser `localStorage`. Do not put your personal API key in the source code, GitHub, or Cloudflare Pages files. Visitors should use their own key and understand the provider's data terms and billing.
- Do not use real people's resumes in screenshots, demos, test data, or public repositories without permission. Use synthetic/sample resumes.
- This application provides career guidance, not a hiring decision or guarantee of ATS results.

## Project structure

```text
index.html
css/styles.css
js/data.js
js/fileParser.js
js/analyzer.js
js/recommender.js
js/charts.js
js/aiEnhancer.js
js/export.js
js/app.js
start-server.ps1
README.md
_headers
```
