# Performance Guide

This guide covers bundle analysis, lazy loading, and image optimization for PropChain Frontend. Use the existing scripts and components so performance work stays measurable and consistent.

For the mobile IntersectionObserver and skeleton-image helpers, see [Lazy Loading System](./lazy-loading-system.md). For CI jobs, see [CI Pipeline](./CI_PIPELINE.md).

## 1. Bundle Analysis and Budgets

The repository does not include a visual bundle-analyzer package. Use the build output, the size scripts, and browser DevTools to measure real output.

### Build output and chunk inspection

```bash
npm ci
npm run build
```

When the build completes, Next.js prints each route with its size and First Load JS. Record those numbers before and after a change.

To inspect emitted chunks directly:

```bash
du -sh .next/static .next/static/chunks
ls -lhS .next/static/chunks/*.js | head -20
```

### Budget checks

Run these after a successful production build:

```bash
npm run size
npm run perf:budgets
```

- `npm run size` reads `.size-limit.json` and checks the main bundle, framework bundle, and total JS budgets.
- `npm run perf:budgets` runs `scripts/check-performance-budgets.mjs`. It reads `.next/static/chunks` and `.next/build-manifest.json` and checks:
  - initial JS: 220 KB
  - Web3 vendor JS: 180 KB
  - CSS: 60 KB
  - no single initial chunk over 100 KB
- `npm run perf:ci` runs `npm run build` and then `npm run perf:budgets`.

The budget script compares raw file sizes from the build directory, not compressed network transfer sizes. Use DevTools Network for real transfer sizes.

### `build:analyze` and `bundle:measure`

`npm run build:analyze` runs `node scripts/run-analyze-build.mjs`, which starts `next build --webpack` with `ANALYZE=true`.

`BuildStatsPlugin` in `next.config.ts` writes `.next/build-stats.json` only when all of these are true:

- `ANALYZE=true`
- `NODE_ENV` is not `production`
- the compilation is a client webpack build

`next build` sets `NODE_ENV=production`, so `npm run build:analyze` does not emit `.next/build-stats.json`. Treat it as a webpack build command, not as a working stats report.

`npm run bundle:measure` runs `build:analyze` and writes `.next/bundle-analysis/report.json`. It reports the real total size of `.next/static`, but the MetaMask (45 KB), Coinbase (38 KB), and WalletConnect (95 KB) chunk sizes in that report are hardcoded estimates from `scripts/measure-bundle-size.mjs`. Do not cite those estimates as measured production savings. Verify real chunk sizes in the build output or DevTools Network.

### Webpack split groups and package imports

`next.config.ts` configures:

- `optimizePackageImports` for `lucide-react`, `recharts`, `framer-motion`, `wagmi`, and `viem`
- client-only split groups:
  - `web3-vendors` for wagmi, viem, ethers, WalletConnect, MetaMask, and Coinbase packages
  - `chart-vendors` for Recharts and d3 packages
  - `safe-vendors` for Safe packages

Keep wallet SDK imports out of module scope in shared pages and components. A static import pulls the SDK into the initial dependency graph and defeats the split.

### Real-world measurement

After starting a production build, use browser DevTools:

1. **Network:** disable cache, hard reload, and check the initial JS transfer size. Confirm wallet and chart chunks do not load until needed.
2. **Coverage:** open DevTools Coverage and reload to find unused JS on first load.
3. **Performance:** record a trace on a representative property page. Check LCP, CLS, and long tasks.
4. **Lighthouse:** run a mobile audit against the production server, not the dev server.

Compare before and after numbers from the same machine, network profile, and build. Do not claim a speedup from a build-size estimate alone.

## 2. Lazy Loading

Lazy loading is already used in several places. Extend these patterns instead of adding heavy imports to shared layouts.

### Existing boundaries

| Area | Implementation |
| --- | --- |
| Wallet connectors | `src/hooks/useWalletConnector.ts` dynamically imports the MetaMask, Coinbase, and WalletConnect connector modules when the user chooses a wallet. WalletConnect also imports its SDK inside its connector function. |
| Wallet modal | `WalletDisconnectedView` loads `WalletModal` with `next/dynamic` and `ssr: false`. |
| Global widgets | `ClientProviders` dynamically loads `TransactionMonitor`, `NotificationSystem`, `Toaster`, `FloatingComparisonBar`, `MobileBottomNavigation`, and `OnboardingTour` with `ssr: false`. |
| Map | `PropertyMapView` loads `MapCanvas` (Leaflet) on demand with a loading skeleton. |
| Charts | `withLazyChart` in `src/components/LazyChart.tsx` combines `next/dynamic` with an `IntersectionObserver` so the chart loads near the viewport. `TransactionHistory` uses it for transaction analytics. |
| Dashboard widgets | `src/app/dashboard/page.tsx` loads dashboard panels with `next/dynamic` and skeleton fallbacks. |
| Property details | `PropertyDetailServer` loads `MortgageCalculator` with `next/dynamic`. |
| Route loading | Route-level `loading.tsx` files and `Suspense` boundaries wrap property pages with skeleton fallbacks. |

### Adding a lazy component

Use `next/dynamic` for client-only or interaction-only components:

```tsx
"use client";

import dynamic from "next/dynamic";

const HeavyPanel = dynamic(
  () => import("@/components/HeavyPanel").then((m) => m.HeavyPanel),
  {
    ssr: false,
    loading: () => <div className="h-64 animate-pulse rounded-xl bg-gray-100" />,
  },
);
```

Guidelines:

- Use `ssr: false` for browser-only widgets such as maps, wallet modals, and chart libraries that depend on `window`.
- Always provide a loading fallback with the same approximate height as the component so the layout does not jump.
- Put the boundary near the interaction or below-the-fold area, not around the whole page.
- Do not import a wallet connector module directly in a component. Use `connectWallet(walletId)` from `useWalletConnector` so the dynamic import stays intact.
- Use `withLazyChart` when a chart should wait until it is near the viewport.
- Keep skeletons accessible. Use text or `role="status"` where the loading state is meaningful.

### Verify lazy loading

1. Open DevTools Network and filter to JS.
2. Hard reload the page. Confirm wallet connector chunks are not requested on first load.
3. Select a wallet. Confirm the connector chunk is requested only after the click.
4. Open a page with a map or chart. Confirm that chunk loads when the section is rendered, not in the initial page payload.
5. Reload a second time and confirm static chunks come from cache.

## 3. Image Optimization

### Configuration

`next.config.ts` allows remote images only from these HTTPS hosts:

- `images.unsplash.com`
- `ipfs.io`
- `gateway.ipfs.io`
- `cloudflare-ipfs.com`

It also enables AVIF and WebP output. A remote image from any other host is rejected by the image optimizer. Add only trusted hosts when you have a real image source, and prefer local images or an existing allowed gateway.

Static assets under `/_next/static` are served with a one-year immutable cache. Public image files are cached for seven days with stale-while-revalidate.

### Existing components

Prefer these components instead of raw `<img>` in new UI:

- `PropertyCardMedia` in `src/components/property/PropertyCardMedia.tsx`: fixed or aspect-ratio media box, `next/image` with `fill`, responsive `sizes`, loading skeleton, and a same-size placeholder on error. This prevents layout shift and broken-image icons.
- `OptimizedImage`, `PropertyImage`, and `UserAvatar` in `src/components/ui/OptimizedImage.tsx`: wrappers around `next/image` with size styles, blur placeholder, and fallback handling.
- `Gallery` and `ImageLightbox` in `src/components/gallery/`: use `next/image` and reserve display dimensions.
- `docs/lazy-loading-system.md` covers the mobile `SkeletonImage` and `setupLazyLoading` helpers for `data-src` images.

Example with `PropertyCardMedia`:

```tsx
import { PropertyCardMedia } from "@/components/property/PropertyCardMedia";

<PropertyCardMedia
  src={property.imageUrl}
  alt={property.title}
  className="h-56 w-full"
  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
  priority={index < 3}
/>
```

Example with `next/image` for a local image:

```tsx
import Image from "next/image";

<Image
  src="/images/property-placeholder.jpg"
  alt="Modern apartment building"
  width={800}
  height={600}
  sizes="(max-width: 768px) 100vw, 50vw"
  className="h-auto w-full object-cover"
/>
```

### Image checklist

- Use `next/image` and let Next.js resize and convert to AVIF/WebP.
- Set `alt` text for every meaningful image. Use `alt=""` only for decorative images.
- Provide `width` and `height` for fixed images, or use `fill` inside a parent with a defined size or `aspectRatio`.
- Set `sizes` for responsive images so the browser picks an appropriate source.
- Set `priority` only on the main above-the-fold image, such as the first property card or hero. Leave other images lazy by default.
- Do not use `priority` and `loading="lazy"` together.
- Avoid `unoptimized` and raw `<img>` unless there is a specific reason, such as the documented mobile lazy-loading helper.
- Keep image hosts inside `images.remotePatterns`; do not use a wildcard host.
- Check that cards and galleries reserve space before the image loads. `PropertyCardMedia` already does this.

### Verify images

1. Open DevTools Network and filter to Img.
2. Confirm `/_next/image` requests include an appropriate `w` parameter and return `image/avif` or `image/webp` where supported.
3. Check that images below the fold load lazily and the above-the-fold image loads without delay.
4. Confirm there is no layout shift when images finish loading.
5. Check the Elements panel for missing `alt` text and broken image URLs.

## 4. Suggested Workflow for a Performance Change

1. Record baseline build output, `npm run size`, and `npm run perf:budgets`.
2. Make the smallest change: split one heavy widget, add one lazy boundary, or fix one image.
3. Rebuild and run the same budget commands.
4. Compare runtime metrics in DevTools or Lighthouse with the same device and network settings.
5. Include the measured before/after values in the pull request. If you only changed code and did not measure runtime, say that.
6. Run the relevant Jest tests and, for UI changes, check the affected pages in a browser.
