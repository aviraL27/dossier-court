"use client";

import Lenis from "lenis";
import React, { useEffect } from "react";

export interface SmoothScrollProps {
  children: React.ReactNode;
  disabled?: boolean;
}

function isScrollProtectedTarget(node: HTMLElement): boolean {
  if (
    node.tagName === "TEXTAREA" ||
    node.tagName === "SELECT" ||
    node.tagName === "INPUT"
  ) {
    return true;
  }

  return Boolean(
    node.closest(
      "[data-lenis-prevent], textarea, [contenteditable='true'], [role='listbox']"
    )
  );
}

export function SmoothScroll({
  children,
  disabled = false,
}: SmoothScrollProps): React.JSX.Element {
  useEffect(() => {
    if (disabled || typeof window === "undefined") {
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;
    let rafId: number | null = null;
    let destroyed = false;

    const handleAnchorClick = (event: MouseEvent): void => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) {
        return;
      }

      const href = anchor.getAttribute("href");
      if (!href || href === "#") {
        return;
      }

      const id = href.slice(1);
      const section = document.getElementById(id);
      if (!section) {
        return;
      }

      if (lenis) {
        event.preventDefault();
        lenis.scrollTo(section, {
          offset: -76,
          duration: 0.9,
        });
        window.history.pushState(null, "", href);
      }
    };

    const stop = (): void => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
    };

    const start = (): void => {
      stop();
      if (destroyed || motionQuery.matches) {
        return;
      }

      const instance = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.2,
        autoRaf: false,
        prevent: (node: HTMLElement) => isScrollProtectedTarget(node),
      });

      lenis = instance;

      const raf = (time: number): void => {
        if (destroyed || !lenis) {
          return;
        }
        lenis.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };

      rafId = window.requestAnimationFrame(raf);
    };

    const handleMotionChange = (): void => {
      if (motionQuery.matches) {
        stop();
      } else {
        start();
      }
    };

    start();
    document.addEventListener("click", handleAnchorClick);
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      destroyed = true;
      document.removeEventListener("click", handleAnchorClick);
      motionQuery.removeEventListener("change", handleMotionChange);
      stop();
    };
  }, [disabled]);

  return <>{children}</>;
}
