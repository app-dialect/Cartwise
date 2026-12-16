# Contributing to Cartwise

Thanks for helping out!

1. Fork and branch from `main`.
2. `npm install`, then `npx expo start` to run the app.
3. Before opening a pull request, run `npm run typecheck`.
4. Keep comparison logic in `src/compare.ts` / `src/matching.ts` free of UI code.

## Adding a platform data source

Implement `GroceryProvider` (`src/providers/Provider.ts`) and register it in `src/providers/index.ts`. A provider must only use data you are permitted to use under that platform's terms, and must never collect a user's payment details.

Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
