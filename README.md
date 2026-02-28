# CrewDone Crew App

Mobile-first web app for crew members at crew.crewdone.io.

## Setup

```bash
npm install
npm run dev
```

## Environment Variables

Create `.env.local`:

```
NEXT_PUBLIC_API_URL=https://api.crewdone.io
NEXT_PUBLIC_APP_NAME=CrewDone Crew
```

## Deployment

Deploy to Vercel and point `crew.crewdone.io` domain.

## Capacitor Wrap

This app is designed to be wrapped with Capacitor for App Store + Play Store submission.

```bash
npm install @capacitor/core @capacitor/cli @capacitor/ios @capacitor/android
npx cap init "CrewDone Crew" "io.crewdone.crew" --web-dir=out
```
