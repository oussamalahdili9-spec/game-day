"use client";

import { MotionConfig } from "framer-motion";
import { UpgradeProvider } from "@/components/upgrade/UpgradeProvider";
import { AuthProvider } from "@/lib/auth";
import { SetsProvider } from "@/lib/sets";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <SetsProvider>
          <UpgradeProvider>{children}</UpgradeProvider>
        </SetsProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
