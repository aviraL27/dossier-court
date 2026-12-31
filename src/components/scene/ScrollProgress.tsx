"use client";

import React, { useEffect, useRef } from "react";

export interface ScrollProgressProps {
  className?: string;
}

export function ScrollProgress({
  className = "",
}: ScrollProgressProps): React.JSX.Element {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    let rafId: number | null = null;

    const update = (): void => {
      rafId = null;
      const bar = barRef.current;
      if (!bar) {
        return;
      }

      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      bar.style.transform = `scaleX(${progress.toFixed(4)})`;
    };

    const schedule = (): void => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none h-[2px] w-full overflow-hidden bg-transparent ${className}`.trim()}
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left will-change-transform"
        style={{
          transform: "scaleX(0)",
          background:
            "linear-gradient(90deg, color-mix(in oklch, var(--accent, #cfa052) 45%, transparent) 0%, var(--accent, #cfa052) 72%, color-mix(in oklch, var(--accent, #cfa052) 95%, #f5ebd8) 100%)",
        }}
      />
    </div>
  );
}
