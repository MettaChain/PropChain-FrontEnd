
"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { WagmiProvider } from "wagmi";

import "@/lib/i18n";

import { config } from "@/config/wagmi";

import { DomainWarningBanner } from "@/components/DomainWarningBanner";
import { GlobalThemeToggle } from "@/components/GlobalThemeToggle";
import { LoadingProgressBar } from "@/components/LoadingProgressBar";
import { OfflineIndicator } from "@/components/OfflineIndicator";
import { PerformanceMonitor } from "@/components/PerformanceMonitor";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { ThemeProvider } from "@/components/ThemeProvider";

import { ChainAwareProvider } from "@/providers/ChainAwareProvider";
import { QueryProvider } from "@/providers/QueryProvider";

import { useOnboardingStore } from "@/store/onboardingStore";

import HydrationProvider from "./HydrationProvider";

interface ClientProvidersProps {
  children: ReactNode;
}

const ONBOARDING_DELAY = 2000;

// Dynamically loaded components (client-side only)
const TransactionMonitor = dynamic(
  () =>
    import("@/components/TransactionMonitor").then(
      (module) => module.TransactionMonitor,
    ),
  { ssr: false },
);

const NotificationSystem = dynamic(
  () =>
    import("@/components/NotificationSystem").then(
      (module) => module.NotificationSystem,
    ),
  { ssr: false },
);

const Toaster = dynamic(
  () => import("@/components/ui/sonner").then((module) => module.Toaster),
  { ssr: false },
);

const FloatingComparisonBar = dynamic(
  () =>
    import("@/components/FloatingComparisonBar").then(
      (module) => module.FloatingComparisonBar,
    ),
  { ssr: false },
);

const MobileBottomNavigation = dynamic(
  () =>
    import("@/components/MobileBottomNavigation").then(
      (module) => module.MobileBottomNavigation,
    ),
  { ssr: false },
);

const OnboardingTour = dynamic(
  () =>
    import("@/components/OnboardingTour").then(
      (module) => module.OnboardingTour,
    ),
  { ssr: false },
);

export function ClientProviders({ children }: ClientProvidersProps) {
  const startOnboarding = useOnboardingStore(
    (state) => state.startOnboarding,
  );

  const hasCompletedOnboarding = useOnboardingStore(
    (state) => state.hasCompletedOnboarding,
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hasCompletedOnboarding) {
        startOnboarding();
      }
    }, ONBOARDING_DELAY);

    return () => clearTimeout(timer);
  }, [hasCompletedOnboarding, startOnboarding]);

  return (
    <ThemeProvider>
      <WagmiProvider config={config}>
        <QueryProvider>
          <ChainAwareProvider>
            {/* Accessibility: announces application status changes */}
            <div
              id="app-status-announcer"
              aria-live="polite"
              aria-atomic="false"
              className="sr-only"
            />

            {/* Application status and monitoring */}
            <LoadingProgressBar />
            <PerformanceMonitor />
            <ServiceWorkerRegistration />
            <OfflineIndicator />
            <DomainWarningBanner />

            {/* Application content */}
            {children}

            {/* Global application components */}
            <GlobalThemeToggle />
            <TransactionMonitor />
            <NotificationSystem />
            <Toaster />
            <FloatingComparisonBar />
            <MobileBottomNavigation />
            <OnboardingTour />
          </ChainAwareProvider>
        </QueryProvider>
      </WagmiProvider>
    </ThemeProvider>
  );
}
