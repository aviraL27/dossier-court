"use client";

import React, { useEffect, useRef } from "react";

export interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTiltDeg?: number;
  disabled?: boolean;
}

export function TiltCard({
  children,
  className = "",
  maxTiltDeg = 5,
  disabled = false,
}: TiltCardProps): React.JSX.Element {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const enabledRef = useRef<boolean>(false);
  const rafRef = useRef<number | null>(null);
  const pendingRef = useRef<{
    rx: number;
    ry: number;
    px: number;
    py: number;
    active: boolean;
  }>({ rx: 0, ry: 0, px: 50, py: 50, active: false });

  useEffect(() => {
    if (disabled || typeof window === "undefined") {
      enabledRef.current = false;
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");

    const sync = (): void => {
      enabledRef.current = !motionQuery.matches && pointerQuery.matches;
      if (!enabledRef.current && cardRef.current && sheenRef.current) {
        cardRef.current.style.transform = "";
        sheenRef.current.style.opacity = "0";
      }
    };

    sync();
    motionQuery.addEventListener("change", sync);
    pointerQuery.addEventListener("change", sync);

    return () => {
      motionQuery.removeEventListener("change", sync);
      pointerQuery.removeEventListener("change", sync);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [disabled]);

  const flush = (): void => {
    rafRef.current = null;
    const card = cardRef.current;
    const sheen = sheenRef.current;
    if (!card || !sheen) {
      return;
    }

    const { rx, ry, px, py, active } = pendingRef.current;
    if (!active) {
      card.style.transition = "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)";
      card.style.transform =
        "perspective(920px) rotateX(0deg) rotateY(0deg) translateZ(0)";
      sheen.style.opacity = "0";
      return;
    }

    card.style.transition = "transform 110ms ease-out";
    card.style.transform = `perspective(920px) rotateX(${rx.toFixed(
      2
    )}deg) rotateY(${ry.toFixed(2)}deg) translateZ(0)`;
    sheen.style.opacity = "1";
    sheen.style.background = `radial-gradient(320px circle at ${px.toFixed(
      1
    )}% ${py.toFixed(
      1
    )}%, color-mix(in oklch, var(--accent, #cfa052) 13%, transparent), transparent 62%)`;
  };

  const scheduleFlush = (): void => {
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(flush);
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (!enabledRef.current || disabled) {
      return;
    }

    const card = cardRef.current;
    if (!card) {
      return;
    }

    const rect = card.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return;
    }

    const nx = (event.clientX - rect.left) / rect.width;
    const ny = (event.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, nx));
    const clampedY = Math.max(0, Math.min(1, ny));

    pendingRef.current = {
      rx: (0.5 - clampedY) * maxTiltDeg * 2,
      ry: (clampedX - 0.5) * maxTiltDeg * 2,
      px: clampedX * 100,
      py: clampedY * 100,
      active: true,
    };

    scheduleFlush();
  };

  const handlePointerLeave = (): void => {
    if (!enabledRef.current || disabled) {
      return;
    }

    pendingRef.current = {
      rx: 0,
      ry: 0,
      px: 50,
      py: 50,
      active: false,
    };
    scheduleFlush();
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative will-change-transform ${className}`.trim()}
      style={{ transformStyle: "preserve-3d" }}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
