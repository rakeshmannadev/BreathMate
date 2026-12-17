# Keep Breathing

A calm, local-only guided breathing companion built with **React Native, Expo, and TypeScript**.

## Architecture

- **100% On-Device:** No backend, no user authentication, no remote database, and no runtime API calls.
- **Bundled Catalogue:** Breathing techniques are stored in version-controlled JSON bundled with the app and validated at runtime with Zod.
- **Local Persistence:** Preferences, favourites, onboarding state, reminder settings, and session history are stored on-device using `AsyncStorage` behind typed repositories.
- **Local Session Engine:** Breathing phase transitions and countdowns run locally using timestamp-based calculations.
- **Offline-First:** Core functionality works in airplane mode after installation.

## Project Structure

- `src/app/` — Expo Router screens and layouts
- `src/components/` — Reusable UI components
- `docs/` — Architecture decisions (`DECISIONS.md`) and phase tracking (`IMPLEMENTATION_CHECKLIST.md`)
- `doc/BREATHING_APP_FRONTEND_AGENT_GUIDE.md` — Product and engineering specification

## Development Commands

> Note on Windows PowerShell: if `npm.ps1` is restricted by execution policy, use `npm.cmd` and `npx.cmd`.

```bash
# Start Expo dev server
npx expo start

# Run on Android / iOS / Web
npx expo start --android
npx expo start --ios
npx expo start --web

# Quality checks
npm run lint
npm run typecheck
npm test
npx expo-doctor
```
