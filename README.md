# Billing App

A cross-platform billing and sales mobile app built with Expo and React Native. It supports authenticated product browsing, cart management, orders, sales and reports, printer configuration, and Bluetooth thermal receipt printing.

## Features

- Secure login and authentication state
- Product catalog and product management screens
- Shopping cart and order creation
- Order listing and order details
- Sales and report views
- User profile and settings
- Thermal receipt printer setup
- Android, iOS, and web targets
- Bluetooth and location permissions for supported printing devices

## Technology stack

- Expo 54
- React Native 0.81
- React 19
- Expo Router
- TypeScript
- Axios
- Context API
- React Native Thermal Receipt Printer
- Expo Secure Store

## App structure

- `app/` - route-based screens
- `app/(tabs)/` - main tab navigation
- `app/orders/[id].tsx` - order details
- `app/cart.tsx` - cart screen
- `app/login.tsx` - authentication screen
- `app/settings/printer.tsx` - receipt printer configuration
- `context/` - authentication, cart, and printer state
- `services/` - API client and shared types
- `assets/` - application images and icons

## Requirements

- Node.js 18 or newer
- npm
- Expo CLI via `npx expo`
- Android Studio and/or Xcode for native development
- A running billing API, if using the connected backend

## Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/Rokan-Raja/billing-app.git
   cd billing-app
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the Expo development server:

   ```bash
   npx expo start
   ```

4. Open the app with Expo Go, a simulator, or a development build.

## Platform commands

```bash
npm run android
npm run ios
npm run web
npm run lint
```

## API configuration

Configure the backend base URL in `services/api.ts` or the app's environment configuration as used by that file. Use HTTPS for production API endpoints.

## Thermal printer support

The app requests Bluetooth and location permissions on Android for compatible thermal printer discovery and printing. Supported printer models and connection behavior may vary by device and platform.

## Related repository

- [Billing backend](https://github.com/Rokan-Raja/billing-backend)

## Author

Built by [Rokan Raja](https://github.com/Rokan-Raja).
