# Feature: PWA, Navigation, And Platform Layers

## What It Does

Provides installable app behavior, responsive dashboard navigation, and core app shell behavior.

## User-Facing Capabilities

- Add-to-home-screen install prompt.
- iOS-specific install guidance fallback.
- Mobile + desktop dashboard navigation patterns.
- Public informational pages:
  - Pricing
  - Privacy
  - Terms
  - Refund

## Implementation Highlights

- PWA prompt component:
  - `src/components/PWAInstallPrompt.tsx`
- Service worker:
  - `public/sw.js`
- Service worker behavior:
  - Registers in production.
  - In dev, existing registrations are unregistered to avoid stale cache issues.
- App shell and global setup:
  - `src/app/layout.tsx`
  - `src/app/globals.css`

## Routing And Sitemap

- Middleware-like route protection logic:
  - `src/proxy.ts`
- Sitemap generation:
  - `src/app/sitemap.ts`
