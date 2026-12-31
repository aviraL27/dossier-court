"use client";

import React, { useEffect, useRef } from "react";

export type SceneVerdictTone =
  | "neutral"
  | "high-risk"
  | "suspicious"
  | "inconclusive"
  | "legitimate";

export interface CourtroomSceneProps {
  verdictTone?: SceneVerdictTone;
  isBusy?: boolean;
  className?: string;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
  scale: number;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const TONE_COLORS: Record<SceneVerdictTone, Rgb> = {
  neutral: { r: 207, g: 160, b: 82 }, // burnished bronze (#cfa052)
  "high-risk": { r: 212, g: 92, b: 71 }, // vermilion seal
  suspicious: { r: 216, g: 163, b: 76 }, // amber wax
  inconclusive: { r: 200, g: 138, b: 69 }, // ochre
  legitimate: { r: 88, g: 173, b: 130 }, // verdigris jade
};

const TONE_LABELS: Record<SceneVerdictTone, string> = {
  neutral: "Interactive architectural bronze and obsidian balance monolith",
  "high-risk":
    "Interactive balance monolith tinted vermilion indicating high risk verdict",
  suspicious:
    "Interactive balance monolith tinted amber indicating suspicious verdict",
  inconclusive:
    "Interactive balance monolith tinted ochre indicating inconclusive verdict",
  legitimate:
    "Interactive balance monolith tinted jade indicating likely legitimate verdict",
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgba(c: Rgb, a: number): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(
    c.b
  )}, ${a.toFixed(3)})`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: lerp(a.r, b.r, t),
    g: lerp(a.g, b.g, t),
    b: lerp(a.b, b.b, t),
  };
}

function rotateX(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x, y: p.y * c - p.z * s, z: p.y * s + p.z * c };
}

function rotateY(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c + p.z * s, y: p.y, z: -p.x * s + p.z * c };
}

function rotateZ(p: Vec3, angle: number): Vec3 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c, z: p.z };
}

function project(
  p: Vec3,
  cx: number,
  cy: number,
  fov: number,
  unit: number
): ProjectedPoint {
  const dist = fov + p.z;
  const scale = fov / Math.max(dist, 0.5);
  return {
    x: cx + p.x * unit * scale,
    y: cy + p.y * unit * scale,
    z: p.z,
    scale,
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

interface DrawItem {
  depth: number;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

interface RingConfig {
  radius: number;
  segments: number;
  tiltX: number;
  tiltZ: number;
  yawOffset: number;
  lineWidth: number;
  alpha: number;
  ticks?: boolean;
  cardinals?: boolean;
}

interface FacetConfig {
  orbitRadius: number;
  orbitAngle: number;
  orbitY: number;
  width: number;
  height: number;
  tiltX: number;
  tiltY: number;
  lines: number;
}

const LIGHT_DIR = normalize({ x: -0.45, y: -0.68, z: -0.58 });
const OBSIDIAN_BASE: Rgb = { r: 22, g: 19, b: 16 };
const IVORY_SPECULAR: Rgb = { r: 242, g: 232, b: 214 };

export function CourtroomScene({
  verdictTone = "neutral",
  isBusy = false,
  className = "",
}: CourtroomSceneProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toneRef = useRef<SceneVerdictTone>(verdictTone);
  const busyRef = useRef<boolean>(isBusy);
  const redrawRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    toneRef.current = verdictTone;
    redrawRef.current?.();
  }, [verdictTone]);

  useEffect(() => {
    busyRef.current = isBusy;
    redrawRef.current?.();
  }, [isBusy]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId: number | null = null;
    let lastTime = performance.now();
    let elapsed = 0;

    // Smooth camera & color state
    let pointerX = 0;
    let pointerY = 0;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let scrollYaw = 0;
    let targetScrollYaw = 0;
    let currentColor: Rgb = { ...TONE_COLORS[toneRef.current] };
    let busyBlend = busyRef.current ? 1 : 0;

    const resize = (): void => {
      const rect = container.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(240, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const transformWorld = (
      p: Vec3,
      camYaw: number,
      camPitch: number
    ): Vec3 => {
      return rotateX(rotateY(p, camYaw), camPitch);
    };

    const renderFrame = (timeSec: number): void => {
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const unit = Math.min(width, height) * 0.34;
      const fov = 4.6;

      const accent = currentColor;
      const highlight = mixRgb(accent, IVORY_SPECULAR, 0.52);
      const deepAccent = mixRgb(OBSIDIAN_BASE, accent, 0.36);

      // Subtle atmospheric radial wash behind monolith (warm, restrained — never neon)
      const haloRadius = unit * (1.38 + busyBlend * 0.08);
      const halo = ctx.createRadialGradient(
        cx,
        cy - unit * 0.05,
        unit * 0.08,
        cx,
        cy,
        haloRadius
      );
      halo.addColorStop(0, rgba(accent, 0.14 + busyBlend * 0.06));
      halo.addColorStop(0.45, rgba(accent, 0.045));
      halo.addColorStop(1, "rgba(17, 15, 13, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle ground reference ellipse far below
      const floorY = unit * 1.18;
      ctx.save();
      ctx.strokeStyle = rgba(accent, 0.12);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy + floorY * 0.72, unit * 0.62, unit * 0.11, 0, 0, Math.PI * 2);
      ctx.stroke();
      const shadowGrad = ctx.createRadialGradient(
        cx,
        cy + floorY * 0.72,
        2,
        cx,
        cy + floorY * 0.72,
        unit * 0.52
      );
      shadowGrad.addColorStop(0, rgba(accent, 0.12));
      shadowGrad.addColorStop(1, "rgba(17, 15, 13, 0)");
      ctx.fillStyle = shadowGrad;
      ctx.fill();
      ctx.restore();

      const camYaw = pointerX * 0.42 + scrollYaw;
      const camPitch = -0.18 + pointerY * 0.28;
      const slowSpin = timeSec * (0.19 + busyBlend * 0.48);

      const drawItems: DrawItem[] = [];

      // 1. Vertical plumb axis (courtroom balance line)
      const axisTop = transformWorld({ x: 0, y: -1.36, z: 0 }, camYaw, camPitch);
      const axisBottom = transformWorld({ x: 0, y: 1.36, z: 0 }, camYaw, camPitch);
      drawItems.push({
        depth: (axisTop.z + axisBottom.z) * 0.5 + 0.04,
        draw: (c) => {
          const p1 = project(axisTop, cx, cy, fov, unit);
          const p2 = project(axisBottom, cx, cy, fov, unit);
          const grad = c.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
          grad.addColorStop(0, rgba(accent, 0));
          grad.addColorStop(0.18, rgba(accent, 0.45));
          grad.addColorStop(0.5, rgba(highlight, 0.55));
          grad.addColorStop(0.82, rgba(accent, 0.45));
          grad.addColorStop(1, rgba(accent, 0));
          c.strokeStyle = grad;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(p1.x, p1.y);
          c.lineTo(p2.x, p2.y);
          c.stroke();

          // Upper & lower diamond finials
          for (const endY of [-1.08, 1.08]) {
            const fp = project(
              transformWorld({ x: 0, y: endY, z: 0 }, camYaw, camPitch),
              cx,
              cy,
              fov,
              unit
            );
            const s = 3.5 * fp.scale;
            c.fillStyle = rgba(highlight, 0.85);
            c.beginPath();
            c.moveTo(fp.x, fp.y - s);
            c.lineTo(fp.x + s * 0.72, fp.y);
            c.lineTo(fp.x, fp.y + s);
            c.lineTo(fp.x - s * 0.72, fp.y);
            c.closePath();
            c.fill();
          }
        },
      });

      // 2. Interlocking brass balance rings + equatorial astrolabe ring
      const rings: RingConfig[] = [
        {
          radius: 1.08,
          segments: 88,
          tiltX: Math.PI * 0.44,
          tiltZ: 0.08,
          yawOffset: slowSpin * 0.45,
          lineWidth: 1.35,
          alpha: 0.72,
          ticks: true,
          cardinals: true,
        },
        {
          radius: 0.91,
          segments: 76,
          tiltX: 0.62,
          tiltZ: -0.58 + Math.sin(timeSec * 0.42) * 0.06,
          yawOffset: -slowSpin * 0.72,
          lineWidth: 1.5,
          alpha: 0.86,
          cardinals: true,
        },
        {
          radius: 0.74,
          segments: 68,
          tiltX: -0.48 + Math.cos(timeSec * 0.36) * 0.05,
          tiltZ: 0.74,
          yawOffset: slowSpin * 1.05,
          lineWidth: 1.15,
          alpha: 0.68,
        },
      ];

      for (const ring of rings) {
        const pts: Vec3[] = [];
        for (let i = 0; i < ring.segments; i++) {
          const theta = (i / ring.segments) * Math.PI * 2;
          let p: Vec3 = {
            x: Math.cos(theta) * ring.radius,
            y: Math.sin(theta) * ring.radius,
            z: 0,
          };
          p = rotateX(p, ring.tiltX);
          p = rotateZ(p, ring.tiltZ);
          p = rotateY(p, ring.yawOffset);
          pts.push(transformWorld(p, camYaw, camPitch));
        }

        for (let i = 0; i < ring.segments; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % ring.segments];
          const midZ = (a.z + b.z) * 0.5;
          const depthFactor = Math.max(0.2, Math.min(1, 1 - (midZ + 1.1) / 2.3));
          const segAlpha = ring.alpha * (0.24 + depthFactor * 0.76);
          const segColor = depthFactor > 0.62 ? highlight : accent;
          const lw = ring.lineWidth * (0.65 + depthFactor * 0.55);

          drawItems.push({
            depth: midZ,
            draw: (c) => {
              const pa = project(a, cx, cy, fov, unit);
              const pb = project(b, cx, cy, fov, unit);
              c.strokeStyle = rgba(segColor, segAlpha);
              c.lineWidth = lw;
              c.lineCap = "round";
              c.beginPath();
              c.moveTo(pa.x, pa.y);
              c.lineTo(pb.x, pb.y);
              c.stroke();
            },
          });

          if (ring.ticks && i % 2 === 0) {
            const isMajor = i % 11 === 0;
            const innerR = ring.radius * (isMajor ? 0.915 : 0.958);
            const theta = (i / ring.segments) * Math.PI * 2;
            let tp: Vec3 = {
              x: Math.cos(theta) * innerR,
              y: Math.sin(theta) * innerR,
              z: 0,
            };
            tp = rotateX(tp, ring.tiltX);
            tp = rotateZ(tp, ring.tiltZ);
            tp = rotateY(tp, ring.yawOffset);
            const tWorld = transformWorld(tp, camYaw, camPitch);
            drawItems.push({
              depth: tWorld.z - 0.002,
              draw: (c) => {
                const pa = project(a, cx, cy, fov, unit);
                const pb = project(tWorld, cx, cy, fov, unit);
                c.strokeStyle = rgba(
                  isMajor ? highlight : accent,
                  segAlpha * (isMajor ? 0.85 : 0.45)
                );
                c.lineWidth = isMajor ? 1.15 : 0.75;
                c.beginPath();
                c.moveTo(pa.x, pa.y);
                c.lineTo(pb.x, pb.y);
                c.stroke();
              },
            });
          }

          if (ring.cardinals && i % (ring.segments / 4) === 0) {
            drawItems.push({
              depth: a.z - 0.008,
              draw: (c) => {
                const pa = project(a, cx, cy, fov, unit);
                const rDot = (2.1 + depthFactor * 1.4) * pa.scale;
                c.fillStyle = rgba(highlight, 0.35 + depthFactor * 0.6);
                c.beginPath();
                c.arc(pa.x, pa.y, rDot, 0, Math.PI * 2);
                c.fill();
              },
            });
          }
        }
      }

      // 3. Central faceted octagonal obsidian evidence seal monolith
      const sides = 8;
      const coreR = 0.42;
      const coreBeltH = 0.14;
      const coreApexH = 0.56;
      const coreYaw = -slowSpin * 0.65 + 0.25;
      const coreBob = Math.sin(timeSec * 0.9) * 0.032;

      const makeCorePt = (x: number, y: number, z: number): Vec3 => {
        let p = rotateY({ x, y, z }, coreYaw);
        p = rotateZ(p, Math.sin(timeSec * 0.5) * 0.05);
        p.y += coreBob;
        return transformWorld(p, camYaw, camPitch);
      };

      const topApex = makeCorePt(0, -coreApexH, 0);
      const botApex = makeCorePt(0, coreApexH, 0);
      const upperRing: Vec3[] = [];
      const lowerRing: Vec3[] = [];

      for (let i = 0; i < sides; i++) {
        const angle = (i / sides) * Math.PI * 2 + Math.PI / 8;
        upperRing.push(
          makeCorePt(Math.cos(angle) * coreR, -coreBeltH, Math.sin(angle) * coreR)
        );
        lowerRing.push(
          makeCorePt(Math.cos(angle) * coreR, coreBeltH, Math.sin(angle) * coreR)
        );
      }

      const pushFace = (verts: Vec3[]): void => {
        const e1: Vec3 = {
          x: verts[1].x - verts[0].x,
          y: verts[1].y - verts[0].y,
          z: verts[1].z - verts[0].z,
        };
        const e2: Vec3 = {
          x: verts[2].x - verts[0].x,
          y: verts[2].y - verts[0].y,
          z: verts[2].z - verts[0].z,
        };
        const normal = normalize(cross(e1, e2));
        // Back-face cull in view space (camera looks along +Z)
        if (normal.z >= 0.04) {
          return;
        }
        const avgZ =
          verts.reduce((acc, v) => acc + v.z, 0) / verts.length;
        const diffuse = Math.max(0, dot(normal, LIGHT_DIR));
        const spec = Math.pow(diffuse, 3.2);
        const rim = Math.pow(1 - Math.abs(normal.z), 2.1);

        const fillBase = mixRgb(OBSIDIAN_BASE, deepAccent, 0.22 + diffuse * 0.42);
        const faceColor = mixRgb(fillBase, highlight, spec * 0.48 + rim * 0.14);
        const edgeColor = mixRgb(accent, highlight, spec * 0.65 + rim * 0.25);

        drawItems.push({
          depth: avgZ,
          draw: (c) => {
            const pVerts = verts.map((v) => project(v, cx, cy, fov, unit));
            c.beginPath();
            c.moveTo(pVerts[0].x, pVerts[0].y);
            for (let k = 1; k < pVerts.length; k++) {
              c.lineTo(pVerts[k].x, pVerts[k].y);
            }
            c.closePath();
            c.fillStyle = rgba(faceColor, 0.94);
            c.fill();
            c.strokeStyle = rgba(edgeColor, 0.42 + spec * 0.48 + rim * 0.2);
            c.lineWidth = 1.05;
            c.stroke();
          },
        });
      };

      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        pushFace([topApex, upperRing[next], upperRing[i]]);
        pushFace([upperRing[i], upperRing[next], lowerRing[next], lowerRing[i]]);
        pushFace([lowerRing[i], lowerRing[next], botApex]);
      }

      // 4. Engraved octagonal equatorial halo inside the monolith plane
      const sealPoints: Vec3[] = [];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
        sealPoints.push(
          makeCorePt(Math.cos(angle) * (coreR + 0.1), 0, Math.sin(angle) * (coreR + 0.1))
        );
      }
      for (let i = 0; i < 8; i++) {
        const a = sealPoints[i];
        const b = sealPoints[(i + 1) % 8];
        drawItems.push({
          depth: (a.z + b.z) * 0.5,
          draw: (c) => {
            const pa = project(a, cx, cy, fov, unit);
            const pb = project(b, cx, cy, fov, unit);
            c.strokeStyle = rgba(highlight, 0.32);
            c.lineWidth = 0.85;
            c.beginPath();
            c.moveTo(pa.x, pa.y);
            c.lineTo(pb.x, pb.y);
            c.stroke();
          },
        });
      }

      // 5. Three floating translucent hairline evidence facets
      const facets: FacetConfig[] = [
        {
          orbitRadius: 1.24,
          orbitAngle: 0.45 + slowSpin * 0.38,
          orbitY: -0.34 + Math.sin(timeSec * 0.7) * 0.04,
          width: 0.3,
          height: 0.21,
          tiltX: 0.14,
          tiltY: -0.35,
          lines: 3,
        },
        {
          orbitRadius: 1.28,
          orbitAngle: 2.55 + slowSpin * 0.38,
          orbitY: 0.28 + Math.cos(timeSec * 0.62) * 0.045,
          width: 0.28,
          height: 0.19,
          tiltX: -0.1,
          tiltY: 0.32,
          lines: 2,
        },
        {
          orbitRadius: 1.18,
          orbitAngle: 4.55 + slowSpin * 0.38,
          orbitY: -0.06 + Math.sin(timeSec * 0.82 + 1.2) * 0.05,
          width: 0.25,
          height: 0.18,
          tiltX: 0.18,
          tiltY: 0.14,
          lines: 2,
        },
      ];

      for (const f of facets) {
        const cx3 = Math.cos(f.orbitAngle) * f.orbitRadius;
        const cz3 = Math.sin(f.orbitAngle) * f.orbitRadius;
        const hw = f.width * 0.5;
        const hh = f.height * 0.5;

        const localToWorld = (lx: number, ly: number): Vec3 => {
          let p: Vec3 = { x: lx, y: ly, z: 0 };
          p = rotateX(p, f.tiltX);
          p = rotateY(p, f.tiltY - f.orbitAngle + Math.PI * 0.5);
          p.x += cx3;
          p.y += f.orbitY;
          p.z += cz3;
          return transformWorld(p, camYaw, camPitch);
        };

        const c0 = localToWorld(-hw, -hh);
        const c1 = localToWorld(hw, -hh);
        const c2 = localToWorld(hw, hh);
        const c3 = localToWorld(-hw, hh);
        const avgZ = (c0.z + c1.z + c2.z + c3.z) * 0.25;
        const depthFactor = Math.max(0.25, Math.min(1, 1 - (avgZ + 1.25) / 2.6));

        const lineSegs: Array<[Vec3, Vec3]> = [];
        for (let l = 0; l < f.lines; l++) {
          const ly = -hh * 0.36 + l * (hh * 0.42);
          const lenFactor = l === f.lines - 1 ? 0.38 : 0.72;
          lineSegs.push([
            localToWorld(-hw * 0.68, ly),
            localToWorld(hw * lenFactor, ly),
          ]);
        }

        drawItems.push({
          depth: avgZ,
          draw: (c) => {
            const p0 = project(c0, cx, cy, fov, unit);
            const p1 = project(c1, cx, cy, fov, unit);
            const p2 = project(c2, cx, cy, fov, unit);
            const p3 = project(c3, cx, cy, fov, unit);

            c.beginPath();
            c.moveTo(p0.x, p0.y);
            c.lineTo(p1.x, p1.y);
            c.lineTo(p2.x, p2.y);
            c.lineTo(p3.x, p3.y);
            c.closePath();

            c.fillStyle = rgba(OBSIDIAN_BASE, 0.35 + depthFactor * 0.32);
            c.fill();
            c.strokeStyle = rgba(accent, 0.22 + depthFactor * 0.42);
            c.lineWidth = 0.9;
            c.stroke();

            // Minimal dossier hairline marks on facet
            c.strokeStyle = rgba(highlight, 0.22 + depthFactor * 0.34);
            c.lineWidth = 0.85;
            for (const [la, lb] of lineSegs) {
              const pla = project(la, cx, cy, fov, unit);
              const plb = project(lb, cx, cy, fov, unit);
              c.beginPath();
              c.moveTo(pla.x, pla.y);
              c.lineTo(plb.x, plb.y);
              c.stroke();
            }
          },
        });
      }

      // Painter's algorithm: farthest first
      drawItems.sort((a, b) => b.depth - a.depth);
      for (const item of drawItems) {
        item.draw(ctx);
      }

      // Subtle concentric scan pulse when a trial is actively running
      if (busyBlend > 0.02) {
        const pulse = (timeSec * 0.72) % 1;
        const pulseRadius = unit * (0.48 + pulse * 0.92);
        const pulseAlpha = (1 - pulse) * 0.36 * busyBlend;
        ctx.strokeStyle = rgba(highlight, pulseAlpha);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const tick = (now: number): void => {
      rafId = null;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      const damp = 1 - Math.exp(-dt * 5.2);
      pointerX = lerp(pointerX, targetPointerX, damp);
      pointerY = lerp(pointerY, targetPointerY, damp);
      scrollYaw = lerp(scrollYaw, targetScrollYaw, damp);

      const targetColor = TONE_COLORS[toneRef.current];
      const colorDamp = 1 - Math.exp(-dt * 4.0);
      currentColor = mixRgb(currentColor, targetColor, colorDamp);
      busyBlend = lerp(busyBlend, busyRef.current ? 1 : 0, colorDamp);

      renderFrame(elapsed);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const drawStatic = (): void => {
      currentColor = { ...TONE_COLORS[toneRef.current] };
      busyBlend = busyRef.current ? 1 : 0;
      renderFrame(0.65);
    };

    const startLoop = (): void => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (reducedMotion) {
        drawStatic();
      } else {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    redrawRef.current = () => {
      if (reducedMotion) {
        drawStatic();
      }
    };

    const handlePointerMove = (event: PointerEvent): void => {
      if (reducedMotion) {
        return;
      }
      const rect = container.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      targetPointerX = Math.max(-1, Math.min(1, nx));
      targetPointerY = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = (): void => {
      targetPointerX = 0;
      targetPointerY = 0;
    };

    const handleScroll = (): void => {
      if (reducedMotion) {
        return;
      }
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      targetScrollYaw = progress * 0.85;
    };

    const handleMotionChange = (): void => {
      reducedMotion = motionQuery.matches;
      startLoop();
    };

    resize();
    handleScroll();
    startLoop();

    const ro = new ResizeObserver(() => {
      resize();
      if (reducedMotion) {
        drawStatic();
      }
    });
    ro.observe(container);

    container.addEventListener("pointermove", handlePointerMove);
    container.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      redrawRef.current = null;
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      ro.disconnect();
      container.removeEventListener("pointermove", handlePointerMove);
      container.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
      motionQuery.removeEventListener("change", handleMotionChange);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={TONE_LABELS[verdictTone]}
      className={`relative aspect-square w-full select-none overflow-hidden ${className}`.trim()}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-hidden="true"
      />
    </div>
  );
}
