"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { SmoothScroll } from "./smooth-scroll";
import { PageTransitionProvider } from "./page-transition";
import { ScrollProgress } from "./reveal";

export function MotionProviders({ children }: { children: ReactNode }) {
  return (
    // reducedMotion="user": transforms are skipped for people who ask their OS for less motion
    <MotionConfig reducedMotion="user">
      <SmoothScroll>
        <PageTransitionProvider>
          <ScrollProgress />
          {children}
        </PageTransitionProvider>
      </SmoothScroll>
    </MotionConfig>
  );
}
