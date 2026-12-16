<div align="center">

# 🛒 Cartwise

**One cart. Three quick-commerce apps. The best price, or the fastest delivery. Your call.**

![Android](https://img.shields.io/badge/Android-3DDC84?logo=android&logoColor=white)
![iOS](https://img.shields.io/badge/iOS-111?logo=apple)
![Expo](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
[![CI](https://github.com/app-dialect/Cartwise/actions/workflows/ci.yml/badge.svg)](https://github.com/app-dialect/Cartwise/actions/workflows/ci.yml)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
![Status: preview](https://img.shields.io/badge/status-preview-orange)
[![Download APK](https://img.shields.io/github/v/release/app-dialect/Cartwise?include_prereleases&label=download%20APK&color=1B8A3A&logo=android)](https://github.com/app-dialect/Cartwise/releases/latest/download/Cartwise.apk)

[**⬇️ Download for Android**](https://github.com/app-dialect/Cartwise/releases/latest/download/Cartwise.apk) · [Features](#-features) · [Install](#-install) · [How it decides](#-how-it-decides) · [Run it](#-run-it-developers) · [Roadmap](#-roadmap) · [Privacy](#-privacy) · [Contribute](#-contributing)

<br>

<img src="docs/images/browse.png" width="300" alt="Cartwise browse screen: each product shows its price on Zepto, Blinkit and Swiggy Instamart, with the best one ticked">
&nbsp;&nbsp;
<img src="docs/images/cart.png" width="300" alt="Cartwise cart screen: the best plan puts the whole cart on one app with items, fees and delivery time">

</div>

<br>

Daily groceries in India now come from three apps that all deliver in minutes, and the same litre of milk costs a different amount on each. **Cartwise puts them side by side.** Search once, see every product's price on Zepto, Blinkit and Swiggy Instamart, build one cart, and Cartwise tells you where to order it: the lowest total *including delivery and handling fees*, or the fastest arrival.

> [!IMPORTANT]
> **Preview.** Cartwise currently runs on a built-in demo catalogue with made-up prices. Live prices need a data source for each platform; see [Roadmap](#-roadmap). Cartwise is an independent project and is not affiliated with, endorsed by or sponsored by Zepto, Blinkit (Zomato/Eternal) or Swiggy. All trademarks belong to their owners.

## ✨ Features

|  |  |
|---|---|
| 🔎 **One search, three apps** | Every result shows the price on all three platforms, with out-of-stock and not-listed marked, and the winner ticked. |
| 💰⚡ **Cheapest or Fastest** | One toggle. *Cheapest* minimises what you actually pay. *Fastest* minimises when your last bag arrives. |
| 🧮 **Fees counted, not hidden** | Delivery fees, free-delivery thresholds and handling charges go into every total, so a ₹2 saving that costs a ₹30 delivery fee never wins. |
| 🧩 **Smart split** | Cartwise checks every combination of apps and only splits your cart when the split actually saves money after fees. |
| 📍 **By pincode** | Prices and delivery times follow your pincode. |
| 🔒 **Your money stays with you** | You pay inside each platform's own app with your saved UPI or card. Cartwise never sees or stores payment details. |
| 📱 **Android and iOS** | One React Native codebase, built with Expo. |

## 📲 Install

### Android

1. On your phone, tap **[Download Cartwise.apk](https://github.com/app-dialect/Cartwise/releases/latest/download/Cartwise.apk)** (or pick a version on the [Releases page](https://github.com/app-dialect/Cartwise/releases)).
2. Open the downloaded file. If Android asks, allow your browser or Files app to **install unknown apps**.
3. Tap **Install**, then open Cartwise.

The preview APK is signed with a development key, so Play Protect may show a warning; tap **Install anyway**. A Play Store release will come with a proper signing key.

### iPhone

Apple doesn't allow installing apps from a download link. Cartwise for iPhone will come through **TestFlight** and then the **App Store**. Until then, developers can run it with Expo Go (see [Run it](#-run-it-developers)).

## 🧠 How it decides

1. Each platform is queried in parallel for the search and for its delivery terms at your pincode (ETA, delivery fee, free-delivery threshold, handling fee). One platform failing never hides the others.
2. Listings are matched across platforms on brand + name + normalised pack size (`1 L` = `1000 ml`, `1 kg` = `1000 g`).
3. For the cart, Cartwise tries every non-empty set of platforms (7 for three apps). Within a set, each item goes to its cheapest in-stock listing; fees are added per order.
4. **Cheapest** picks the lowest grand total. **Fastest** picks the earliest arrival of the last order, then the lowest total. Ties go to fewer deliveries.

The logic lives in [`src/compare.ts`](src/compare.ts) and [`src/matching.ts`](src/matching.ts) and has no UI dependencies.

## 🚀 Run it (developers)

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go on Android or iOS, or press `w` for the web preview.

To publish a new Android download, raise `version` in `package.json` (and `app.json`) and push to `main`. GitHub Actions builds the APK and publishes it as release `v<version>` ([`release.yml`](.github/workflows/release.yml)).

Store builds go through EAS (profiles are in [`eas.json`](eas.json)):

```bash
npx eas-cli@latest build --platform all --profile production
```

## 🗺 Roadmap

- [ ] **Live prices.** Each platform plugs in through one interface, [`GroceryProvider`](src/providers/Provider.ts): `search`, `quote`, `handoffUrl`. None of the three publishes a public API, so a live provider needs a partner agreement, an authorised data feed, or a backend you operate within each platform's terms.
- [ ] **One-tap ordering.** Today "Order on …" shows your list and opens that platform's app on a search for your items; you add them and pay there. A pre-filled cart needs platform support (deep link or partner API).
- [ ] Fuzzy product matching (and barcodes) for real catalogues that name things differently.
- [ ] Saved lists, price-drop alerts, price history.
- [ ] Location from GPS instead of a typed pincode.

## 🔐 Privacy

No account, no analytics, no payment data. The pincode and your cart stay on your phone. See [SECURITY.md](SECURITY.md) to report a problem.

## 🤝 Contributing

Issues and pull requests are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## 📄 License

[MIT](LICENSE)
