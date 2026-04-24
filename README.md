# Portfolio + Firebase (Hosting and Functions)

## Architecture

- Frontend: Next.js App Router UI and dashboard pages
- Backend: Firebase Functions in `functions/` for Salesforce OAuth
- Data layer used by dashboard: App routes in `app/api/*` backed by local JSON datastore

## Project Layout

- `app/` UI pages and app API routes
- `components/` reusable UI components
- `data/` local persisted dashboard data
- `functions/` Firebase backend functions
- `public/` static assets
- `firebase.json` Firebase deploy configuration
- `.firebaserc` Firebase project alias configuration

## Environment Variables

Frontend-safe variables only in `.env`:

- `NEXT_PUBLIC_FIREBASE_*`
- `NEXT_PUBLIC_SALESFORCE_LOGIN_URL`

Never put Salesforce secrets in frontend `.env`.
Use Firebase Functions config:

```bash
firebase functions:config:set salesforce.client_id="..."
firebase functions:config:set salesforce.client_secret="..."
firebase functions:config:set salesforce.redirect_uri="https://us-central1-<project-id>.cloudfunctions.net/authCallback"
firebase functions:config:set salesforce.login_url="https://login.salesforce.com"
firebase functions:config:set salesforce.frontend_redirect="https://<frontend-domain>/dashboard"
```

## Run

```bash
npm install
npm run dev
```

## Deploy

Functions only:

```bash
npm run deploy:functions
```

Hosting only:

```bash
npm run deploy:hosting
```

## Git Cleanup (one-time if artifacts were tracked)

```bash
git rm -r --cached .firebase
git rm -r --cached node_modules
git rm -r --cached dist
git rm -r --cached build
```

Then commit `.gitignore` updates.
