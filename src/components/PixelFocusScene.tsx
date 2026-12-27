"use client";

import { useEffect, useRef, useState } from "react";

interface PixelFocusSceneProps {
  trackTitle: string;
  isPlaying: boolean;
  isBuffering: boolean;
  onMonitorClick: () => void;
  timerDisplay: string;
  isTimerRunning: boolean;
  isTimerFinished: boolean;
  isTimerRinging: boolean;
  onTimerToggle: () => void;
  onTimerReset: () => void;
  onTimerSetClick: () => void;
}

const LOGICAL_WIDTH = 240;
const LOGICAL_HEIGHT = 150;

// Monitor inner screen bounds on the 240x150 pixel grid
const SCREEN_X = 133;
const SCREEN_Y = 45;
const SCREEN_W = 80;
const SCREEN_H = 46;

// Rectangular desk timer inner face bounds on the 240x150 pixel grid
const TIMER_X = 81;
const TIMER_Y = 112;
const TIMER_W = 42;
const TIMER_H = 20;

interface RainDrop {
  x: number;
  y: number;
  speed: number;
  length: number;
  layer: 0 | 1;
}

interface Star {
  x: number;
  y: number;
  phase: number;
  color: string;
  size: 1 | 2;
}

interface Building {
  x: number;
  w: number;
  h: number;
  color: string;
  windows: Array<{
    rx: number;
    ry: number;
    rw: number;
    color: string;
    blinkSeed: number;
  }>;
}

function createInitialRain(): RainDrop[] {
  const drops: RainDrop[] = [];
  for (let i = 0; i < 64; i++) {
    const layer: 0 | 1 = i % 3 === 0 ? 1 : 0;
    drops.push({
      x: 14 + ((i * 29) % 124),
      y: 20 + ((i * 17) % 82),
      speed: layer === 1 ? 2.4 + (i % 3) * 0.4 : 1.4 + (i % 2) * 0.35,
      length: layer === 1 ? 5 : 3,
      layer,
    });
  }
  return drops;
}

const STARS: Star[] = [
  { x: 24, y: 27, phase: 0, color: "#e8eef7", size: 1 },
  { x: 38, y: 24, phase: 1.4, color: "#cbd8ea", size: 1 },
  { x: 52, y: 31, phase: 2.3, color: "#d6b8c9", size: 1 },
  { x: 64, y: 26, phase: 0.7, color: "#e8eef7", size: 1 },
  { x: 83, y: 29, phase: 1.9, color: "#b7e4df", size: 1 },
  { x: 96, y: 34, phase: 3.1, color: "#e8eef7", size: 1 },
  { x: 112, y: 25, phase: 0.4, color: "#cbd8ea", size: 1 },
  { x: 121, y: 37, phase: 2.8, color: "#f1f5f9", size: 2 },
  { x: 126, y: 31, phase: 1.1, color: "#cbd8ea", size: 1 },
  { x: 31, y: 42, phase: 2.1, color: "#cbd8ea", size: 1 },
  { x: 89, y: 44, phase: 0.9, color: "#e2e8f0", size: 1 },
];

function createSkyline(): Building[] {
  const specs: Array<{ x: number; w: number; h: number; front: boolean }> = [
    { x: 14, w: 11, h: 28, front: false },
    { x: 24, w: 12, h: 42, front: true },
    { x: 36, w: 10, h: 22, front: false },
    { x: 45, w: 17, h: 54, front: true },
    { x: 62, w: 11, h: 24, front: false },
    { x: 75, w: 14, h: 30, front: false },
    { x: 88, w: 15, h: 34, front: true },
    { x: 102, w: 13, h: 44, front: true },
    { x: 115, w: 10, h: 26, front: false },
    { x: 123, w: 11, h: 36, front: true },
  ];

  const winColors = ["#f0d4b0", "#deb58f", "#c29478", "#fae8cf"];

  return specs.map((spec, idx) => {
    const windows: Building["windows"] = [];
    for (let ry = 4; ry < spec.h - 6; ry += 4) {
      for (let rx = 2; rx < spec.w - 3; rx += 4) {
        const hash = (idx * 31 + rx * 17 + ry * 13) % 11;
        if (hash < 6) {
          windows.push({
            rx,
            ry,
            rw: hash % 2 === 0 ? 3 : 2,
            color: winColors[hash % winColors.length],
            blinkSeed: (idx * 7 + rx + ry) % 19,
          });
        }
      }
    }
    return {
      x: spec.x,
      w: spec.w,
      h: spec.h,
      color: spec.front ? "#080b10" : "#10141c",
      windows,
    };
  });
}

const SKYLINE = createSkyline();

/**
 * Draws the mini 8-bit Antigravity logo sprite (24x24 logical pixels)
 * matching the curved rainbow-to-blue "A" mark.
 */
function drawAntigravitySprite(
  ctx: CanvasRenderingContext2D,
  originX: number,
  originY: number,
  glowPulse: boolean
) {
  const size = 24;
  const mask: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );
  const colors: string[][] = Array.from({ length: size }, () =>
    Array(size).fill("")
  );

  for (let py = 0; py < size; py++) {
    const v = py / (size - 1);
    const outerHalf = Math.pow(Math.max(v, 0.001), 0.54) * 0.94;
    const innerHalf =
      v > 0.56 ? Math.pow((v - 0.56) / 0.44, 0.58) * 0.57 : -1;

    for (let px = 0; px < size; px++) {
      const u = (px / (size - 1)) * 2 - 1;
      const absU = Math.abs(u);

      const footRoundTrim = v > 0.92 && absU > 0.87 ? 0.08 : 0;
      const insideOuter = absU <= outerHalf - footRoundTrim;
      const outsideInner = innerHalf < 0 || absU >= innerHalf;

      if (insideOuter && outsideInner) {
        mask[py][px] = true;

        const dither = (px + py) % 2 === 0;
        let color = "#2979ff";

        if (v < 0.16) {
          color = u > 0.06 ? "#f97316" : "#facc15";
        } else if (v < 0.44 && u < -0.08) {
          if (v < 0.24) {
            color = dither ? "#84cc16" : "#34a853";
          } else if (v < 0.36) {
            color = "#34a853";
          } else {
            color = dither ? "#22c55e" : "#0ea5e9";
          }
        } else if (v < 0.44 && u > 0.06) {
          if (v < 0.28) {
            color = dither ? "#fb7185" : "#ea4335";
          } else if (v < 0.37) {
            color = "#ea4335";
          } else {
            color = dither ? "#a855f7" : "#3b82f6";
          }
        } else if (v < 0.36) {
          color = dither ? "#38bdf8" : "#3b82f6";
        } else if (v > 0.78) {
          color = absU > outerHalf - 0.14 ? "#1d4ed8" : "#2563eb";
        } else {
          color = dither ? "#3b82f6" : "#2979ff";
        }

        if (py <= 2 && glowPulse && Math.abs(u) < 0.22) {
          color = "#fde047";
        }

        colors[py][px] = color;
      }
    }
  }

  // Crisp 1px dark outline
  ctx.fillStyle = "#06080c";
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      if (mask[py][px]) continue;
      const hasNeighbor =
        (py > 0 && mask[py - 1][px]) ||
        (py < size - 1 && mask[py + 1][px]) ||
        (px > 0 && mask[py][px - 1]) ||
        (px < size - 1 && mask[py][px + 1]);
      if (hasNeighbor) {
        ctx.fillRect(originX + px, originY + py, 1, 1);
      }
    }
  }

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      if (mask[py][px]) {
        ctx.fillStyle = colors[py][px];
        ctx.fillRect(originX + px, originY + py, 1, 1);
      }
    }
  }
}

export function PixelFocusScene({
  trackTitle,
  isPlaying,
  isBuffering,
  onMonitorClick,
  timerDisplay,
  isTimerRunning,
  isTimerFinished,
  isTimerRinging,
  onTimerToggle,
  onTimerReset,
  onTimerSetClick,
}: PixelFocusSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);
  const timerFinishedRef = useRef(isTimerFinished);
  const [stageBox, setStageBox] = useState<{
    width: number;
    height: number;
    left: number;
    top: number;
  } | null>(null);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    timerFinishedRef.current = isTimerFinished;
  }, [isTimerFinished]);

  // Compute true full-viewport "cover" geometry so canvas + clickable monitor stay 100% aligned
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateLayout = () => {
      const cw = container.clientWidth;
      const ch = container.clientHeight;
      if (!cw || !ch) return;

      const scale = Math.max(cw / LOGICAL_WIDTH, ch / LOGICAL_HEIGHT);
      const width = Math.ceil(LOGICAL_WIDTH * scale);
      const height = Math.ceil(LOGICAL_HEIGHT * scale);

      // On narrow/portrait viewports, pan so both desk timer and monitor stay visible
      const horizontalBias = cw / ch < 1.2 ? 0.62 : 0.5;
      const left = Math.round((cw - width) * horizontalBias);
      // Slight downward bias so monitor & chair remain comfortably clear of the top nav
      const top = Math.round((ch - height) * 0.55);

      setStageBox({ width, height, left, top });
    };

    updateLayout();
    const observer = new ResizeObserver(updateLayout);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rain = createInitialRain();
    let frame = 0;
    let rafId = 0;
    let lastTick = 0;

    const drawDitherBand = (
      x: number,
      y: number,
      w: number,
      h: number,
      c1: string,
      c2: string
    ) => {
      ctx.fillStyle = c1;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = c2;
      for (let py = y; py < y + h; py++) {
        for (let px = x + (py % 2); px < x + w; px += 2) {
          ctx.fillRect(px, py, 1, 1);
        }
      }
    };

    const render = () => {
      const playing = playingRef.current;
      ctx.imageSmoothingEnabled = false;

      // 1. Deep charcoal-noir room wall (matching user's dark reference)
      ctx.fillStyle = "#090b0f";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle dithered dark-slate wall texture on right side
      ctx.fillStyle = "#11151c";
      for (let y = 0; y < 108; y += 4) {
        for (let x = 138 + (y % 8 === 0 ? 0 : 2); x < LOGICAL_WIDTH; x += 4) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // 2. Dark Midnight Window Sky (x: 14..134, y: 10..102)
      const wx = 14;
      const wy = 10;
      const ww = 120;
      const wh = 92;

      ctx.fillStyle = "#080a0e";
      ctx.fillRect(wx, wy, ww, 26);
      drawDitherBand(wx, wy + 26, ww, 6, "#080a0e", "#0e1218");
      ctx.fillStyle = "#0e1218";
      ctx.fillRect(wx, wy + 32, ww, 18);
      drawDitherBand(wx, wy + 50, ww, 6, "#0e1218", "#141a23");
      ctx.fillStyle = "#141a23";
      ctx.fillRect(wx, wy + 56, ww, 20);
      drawDitherBand(wx, wy + 76, ww, 6, "#141a23", "#19202b");
      ctx.fillStyle = "#19202b";
      ctx.fillRect(wx, wy + 82, ww, 10);

      // Twinkling stars
      for (const star of STARS) {
        const twinkle = Math.sin(frame * 0.14 + star.phase);
        if (twinkle > -0.45) {
          ctx.fillStyle = star.color;
          ctx.fillRect(star.x, star.y, star.size, star.size);
        }
      }

      // Subtle dark horizon skyline base
      ctx.fillStyle = "#0c1016";
      ctx.fillRect(wx, 86, ww, 16);

      // Pixel city skyline
      for (const b of SKYLINE) {
        const topY = 102 - b.h;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, topY, b.w, b.h);

        for (const win of b.windows) {
          const off = win.blinkSeed === 3 && Math.floor(frame / 45) % 4 === 0;
          if (!off) {
            ctx.fillStyle = win.color;
            ctx.fillRect(b.x + win.rx, topY + win.ry, win.rw, 2);
          }
        }
      }

      // Blinking red radio antenna on tallest skyscraper
      ctx.fillStyle = "#1e2430";
      ctx.fillRect(58, 42, 1, 6);
      ctx.fillStyle = Math.floor(frame / 10) % 2 === 0 ? "#e11d48" : "#5c1424";
      ctx.fillRect(58, 41, 1, 1);

      // Subtle neon rooftop accents
      ctx.fillStyle = "#d81b60";
      ctx.fillRect(88, 72, 13, 6);
      ctx.fillStyle = "#f472b6";
      ctx.fillRect(90, 73, 9, 1);

      ctx.fillStyle = "#36a89a";
      ctx.fillRect(103, 65, 6, 13);
      ctx.fillStyle = "#7ee8d8";
      ctx.fillRect(104, 67, 1, 9);

      // 3. Animated 8-bit Rain (clipped inside window panes)
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy + 12, ww, wh - 12);
      ctx.clip();

      for (const drop of rain) {
        ctx.fillStyle = drop.layer === 1 ? "#9bbcf0" : "#516482";
        for (let seg = 0; seg < drop.length; seg++) {
          const rx = Math.round(drop.x - seg * 0.35);
          const ry = Math.round(drop.y + seg);
          ctx.fillRect(rx, ry, 1, 1);
        }

        drop.y += drop.speed;
        drop.x -= drop.speed * 0.32;
        if (drop.y > 103) {
          ctx.fillStyle = "#a7c4ed";
          ctx.fillRect(Math.round(drop.x) - 1, 100, 1, 1);
          ctx.fillRect(Math.round(drop.x) + 1, 100, 1, 1);

          drop.y = 18 + (Math.round(drop.x * 7 + frame) % 10);
          drop.x = 16 + ((drop.x + 122 + (frame % 17)) % 126);
        }
        if (drop.x < 12) {
          drop.x += 124;
        }
      }
      ctx.restore();

      // 4. Matte Black Window Blinds & Frame
      ctx.fillStyle = "#05070a";
      ctx.fillRect(11, 7, 126, 4);
      ctx.fillRect(11, 101, 126, 4);
      ctx.fillRect(11, 7, 4, 98);
      ctx.fillRect(133, 7, 4, 98);
      ctx.fillRect(72, 7, 3, 98);

      ctx.fillStyle = "#181d26";
      ctx.fillRect(15, 101, 118, 1);

      for (let by = 11; by <= 21; by += 3) {
        ctx.fillStyle = "#101319";
        ctx.fillRect(15, by, 118, 2);
        ctx.fillStyle = "#1d222c";
        ctx.fillRect(15, by, 118, 1);
      }
      ctx.fillStyle = "#06080b";
      ctx.fillRect(20, 22, 1, 56);
      ctx.fillRect(19, 54, 3, 9);

      // 5. Dark Framed Wall Poster (upper right)
      ctx.fillStyle = "#05070a";
      ctx.fillRect(198, 10, 30, 27);
      ctx.fillStyle = "#0e121a";
      ctx.fillRect(200, 12, 26, 23);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(205, 16, 4, 9);
      ctx.fillRect(209, 19, 3, 5);
      ctx.fillStyle = "#db2777";
      ctx.fillRect(207, 23, 12, 4);
      ctx.fillRect(212, 17, 5, 10);
      ctx.fillStyle = "#475569";
      ctx.fillRect(205, 31, 6, 1);
      ctx.fillRect(214, 31, 6, 1);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(197, 11, 2, 2);
      ctx.fillRect(227, 11, 2, 2);
      ctx.fillRect(227, 35, 2, 2);

      // 6. Subtle Guitar Neck silhouette left of desk
      ctx.fillStyle = "#07080c";
      ctx.fillRect(68, 106, 6, 10);
      ctx.fillRect(70, 116, 3, 34);
      ctx.fillStyle = "#1f242f";
      ctx.fillRect(69, 108, 1, 1);
      ctx.fillRect(72, 108, 1, 1);
      ctx.fillRect(69, 111, 1, 1);
      ctx.fillRect(72, 111, 1, 1);

      // 7. Dark Espresso Desk Surface & Subtle CRT Glow
      ctx.fillStyle = "#161112";
      ctx.fillRect(78, 105, 162, 45);
      ctx.fillStyle = "#241c1d";
      ctx.fillRect(78, 105, 162, 2);
      ctx.fillStyle = "#0e0b0c";
      ctx.fillRect(78, 123, 162, 27);

      // Subtle dark-teal glow cast from CRT monitor onto desk
      const glowAlpha = playing
        ? 0.14 + Math.sin(frame * 0.22) * 0.03
        : 0.09;
      ctx.fillStyle = `rgba(45, 212, 191, ${glowAlpha.toFixed(3)})`;
      ctx.fillRect(120, 107, 104, 13);

      // Steaming pixel coffee mug on back-left corner of desk
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(83, 97, 9, 9);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(90, 97, 2, 9);
      ctx.fillRect(92, 99, 2, 5);
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(84, 98, 6, 1);
      const steamOffset = Math.floor(frame / 6) % 4;
      ctx.fillStyle = "rgba(203, 213, 225, 0.35)";
      ctx.fillRect(85 + (steamOffset % 2), 94 - steamOffset, 1, 2);
      ctx.fillRect(89 - (steamOffset % 2), 92 - ((steamOffset + 2) % 4), 1, 2);

      // Rectangular 8-bit digital desk timer block on left side of desk
      const timerAlertBlink =
        timerFinishedRef.current && Math.floor(frame / 4) % 2 === 0;
      ctx.fillStyle = "#06080c";
      ctx.fillRect(79, 110, 46, 24); // outer shadow shell
      ctx.fillRect(82, 134, 5, 1); // left rubber foot
      ctx.fillRect(117, 134, 5, 1); // right rubber foot
      ctx.fillStyle = "#171d28";
      ctx.fillRect(80, 111, 44, 22); // dark slate rectangular casing
      ctx.fillStyle = "#293345";
      ctx.fillRect(80, 111, 44, 1); // top bevel highlight
      ctx.fillStyle = timerAlertBlink ? "#3b2308" : "#071a1e";
      ctx.fillRect(TIMER_X, TIMER_Y, TIMER_W, TIMER_H); // recessed LCD face
      // Subtle LCD glow onto desk surface right under timer block
      ctx.fillStyle = timerAlertBlink
        ? "rgba(251, 191, 36, 0.22)"
        : "rgba(45, 212, 191, 0.10)";
      ctx.fillRect(80, 135, 44, 3);

      // Sleek pixel keyboard on desk in front of monitor (matching user's pic)
      ctx.fillStyle = "#0c1016";
      ctx.fillRect(128, 111, 74, 8);
      ctx.fillStyle = "#1f2633";
      ctx.fillRect(129, 111, 72, 7);
      ctx.fillStyle = "#374151";
      for (let kx = 131; kx <= 197; kx += 4) {
        ctx.fillRect(kx, 112, 3, 1);
        ctx.fillRect(kx, 114, 3, 1);
      }
      // Spacebar & bottom key row
      ctx.fillRect(131, 116, 12, 1);
      ctx.fillRect(146, 116, 36, 1);
      ctx.fillRect(185, 116, 15, 1);

      // Pixel mouse on right side of desk
      ctx.fillStyle = "#262f3f";
      ctx.fillRect(216, 112, 9, 6);
      ctx.fillStyle = "#4b5563";
      ctx.fillRect(217, 112, 7, 2);
      ctx.fillStyle = "#0c1016";
      ctx.fillRect(220, 112, 1, 3);
      ctx.fillRect(219, 108, 1, 4);

      // 8. Dark Slate Retro Desktop PC Base Unit
      ctx.fillStyle = "#131822";
      ctx.fillRect(132, 97, 82, 11);
      ctx.fillStyle = "#232c3d";
      ctx.fillRect(132, 97, 82, 2);
      ctx.fillStyle = "#090c12";
      ctx.fillRect(148, 101, 28, 2);
      ctx.fillRect(182, 101, 14, 2);
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(137, 102, 3, 2);
      ctx.fillStyle =
        playing && Math.floor(frame / 5) % 3 === 0 ? "#fbbf24" : "#6b3a0f";
      ctx.fillRect(205, 102, 3, 2);

      // 9. Dark Gunmetal CRT Monitor Casing
      ctx.fillStyle = "#080b10";
      ctx.fillRect(128, 40, 90, 57);
      ctx.fillStyle = "#171d28";
      ctx.fillRect(130, 42, 86, 53);
      ctx.fillStyle = "#293345";
      ctx.fillRect(130, 42, 86, 1);
      ctx.fillStyle = "#070a0f";
      ctx.fillRect(132, 44, 82, 48);
      ctx.fillStyle = playing ? "#2dd4bf" : "#64748b";
      ctx.fillRect(211, 93, 2, 2);

      // Inner CRT Monitor Screen backdrop (deep dark emerald/teal)
      ctx.fillStyle = "#062c30";
      ctx.fillRect(SCREEN_X, SCREEN_Y, SCREEN_W, SCREEN_H);
      ctx.fillStyle = "#093e44";
      ctx.fillRect(SCREEN_X + 2, SCREEN_Y + 2, SCREEN_W - 4, SCREEN_H - 4);

      // Subtle CRT scanlines
      ctx.fillStyle = "rgba(3, 15, 18, 0.28)";
      for (let sy = SCREEN_Y; sy < SCREEN_Y + SCREEN_H; sy += 2) {
        ctx.fillRect(SCREEN_X, sy, SCREEN_W, 1);
      }

      // Subtle animated audio spectrum bars along bottom of CRT when playing
      if (playing) {
        for (let bar = 0; bar < 12; bar++) {
          const h =
            2 +
            Math.floor(Math.abs(Math.sin(frame * 0.35 + bar * 0.9)) * 6);
          ctx.fillStyle = "rgba(94, 234, 212, 0.38)";
          ctx.fillRect(
            SCREEN_X + 8 + bar * 5,
            SCREEN_Y + SCREEN_H - 3 - h,
            3,
            h
          );
        }
      }

      // 10. Dark Matte Desk Chair & Mini 8-Bit Antigravity Logo
      const bobY = playing
        ? Math.round(Math.sin(frame * 0.35))
        : Math.floor(frame / 18) % 2;

      ctx.fillStyle = "#080a0f";
      ctx.fillRect(150, 125, 46, 14);
      ctx.fillStyle = "#131720";
      ctx.fillRect(152, 126, 42, 11);
      ctx.fillStyle = "#222938";
      ctx.fillRect(154, 126, 38, 1);

      ctx.fillStyle = "#0c0f16";
      ctx.fillRect(146, 120, 6, 15);
      ctx.fillRect(194, 120, 6, 15);
      ctx.fillStyle = "#222938";
      ctx.fillRect(146, 120, 6, 2);
      ctx.fillRect(194, 120, 6, 2);

      ctx.fillStyle = "#06080c";
      ctx.fillRect(170, 139, 6, 11);
      ctx.fillStyle = "#151a24";
      ctx.fillRect(171, 139, 2, 11);

      // Mini 8-bit Antigravity Logo sitting on chair, focusing on monitor
      drawAntigravitySprite(
        ctx,
        161,
        111 + bobY,
        playing && Math.floor(frame / 8) % 2 === 0
      );

      // Low chair front lip
      ctx.fillStyle = "#10141c";
      ctx.fillRect(154, 135, 38, 4);
      ctx.fillStyle = "#1e2533";
      ctx.fillRect(156, 135, 34, 1);

      // Floating 8-bit music pixel notes when playing
      if (playing) {
        const n1Y = 36 - (frame % 20);
        const n1X = 221 + Math.round(Math.sin(frame * 0.25) * 2);
        if (n1Y > 18) {
          ctx.fillStyle = "#5eead4";
          ctx.fillRect(n1X, n1Y, 2, 2);
          ctx.fillRect(n1X + 1, n1Y - 4, 1, 4);
          ctx.fillRect(n1X + 2, n1Y - 4, 2, 1);
        }

        const n2Y = 38 - ((frame + 10) % 20);
        const n2X = 122 + Math.round(Math.cos(frame * 0.22) * 2);
        if (n2Y > 20) {
          ctx.fillStyle = "#f472b6";
          ctx.fillRect(n2X, n2Y, 2, 2);
          ctx.fillRect(n2X + 1, n2Y - 4, 1, 4);
          ctx.fillRect(n2X + 2, n2Y - 4, 2, 1);
        }
      }
    };

    const tick = (now: number) => {
      if (now - lastTick >= 80) {
        lastTick = now;
        frame++;
        render();
      }
      rafId = window.requestAnimationFrame(tick);
    };

    render();
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  const shouldScroll = trackTitle.length > 18;

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 overflow-hidden bg-[#080a0e] select-none"
    >
      <div
        style={
          stageBox
            ? {
                width: `${stageBox.width}px`,
                height: `${stageBox.height}px`,
                left: `${stageBox.left}px`,
                top: `${stageBox.top}px`,
              }
            : {
                inset: 0,
              }
        }
        className="absolute"
      >
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          aria-label="8-bit dark night study room with raining city window and mini Antigravity character focusing on a desktop monitor"
          className="pixelated block h-full w-full"
        />

        {/* Clickable Monitor Screen Hotspot aligned precisely to CRT screen */}
        <button
          type="button"
          onClick={onMonitorClick}
          aria-label={`Click monitor to pick music and adjust audio. Currently selected: ${trackTitle}`}
          title="Click monitor for music & audio controls"
          style={{
            left: `${(SCREEN_X / LOGICAL_WIDTH) * 100}%`,
            top: `${(SCREEN_Y / LOGICAL_HEIGHT) * 100}%`,
            width: `${(SCREEN_W / LOGICAL_WIDTH) * 100}%`,
            height: `${(SCREEN_H / LOGICAL_HEIGHT) * 100}%`,
          }}
          className="group absolute flex flex-col justify-between overflow-hidden rounded-[2px] border border-teal-300/20 bg-teal-950/35 p-2 text-left transition-all duration-200 hover:border-teal-300/80 hover:bg-teal-900/30 hover:shadow-[0_0_28px_rgba(45,212,191,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 sm:p-3"
        >
          {/* Top CRT mini status row */}
          <div className="flex items-center justify-between gap-1 font-mono text-[9px] uppercase tracking-wider text-teal-200/90 sm:text-xs">
            <span className="inline-flex items-center gap-1.5">
              {isPlaying ? (
                <span
                  className="inline-flex h-2.5 items-end gap-[2px]"
                  aria-hidden="true"
                >
                  <span className="animate-eq-1 h-full w-[2px] bg-teal-300" />
                  <span className="animate-eq-2 h-full w-[2px] bg-teal-300" />
                  <span className="animate-eq-3 h-full w-[2px] bg-teal-300" />
                </span>
              ) : (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isBuffering
                      ? "animate-pulse bg-amber-300"
                      : "bg-teal-300/60"
                  }`}
                />
              )}
              <span>
                {isBuffering ? "LOAD" : isPlaying ? "PLAY" : "IDLE"}
              </span>
            </span>
            <span className="text-teal-200/65 group-hover:text-teal-100">
              ♫
            </span>
          </div>

          {/* Active music title displayed directly on the monitor */}
          <div className="my-auto w-full overflow-hidden">
            {shouldScroll ? (
              <div className="animate-monitor-marquee font-mono text-xs font-medium text-teal-50 drop-shadow-[0_1px_4px_rgba(45,212,191,0.45)] sm:text-sm">
                <span className="pr-10">{trackTitle}</span>
                <span className="pr-10" aria-hidden="true">
                  {trackTitle}
                </span>
              </div>
            ) : (
              <p className="truncate text-center font-mono text-xs font-medium text-teal-50 drop-shadow-[0_1px_4px_rgba(45,212,191,0.45)] sm:text-sm">
                {trackTitle}
              </p>
            )}
          </div>

          {/* Subtle clickable monitor cue */}
          <div className="flex items-center justify-center">
            <span className="rounded bg-black/45 px-2 py-0.5 font-mono text-[8px] uppercase tracking-wider text-teal-200/80 transition-colors group-hover:bg-teal-300/20 group-hover:text-white sm:text-[10px]">
              click monitor
            </span>
          </div>
        </button>

        {/* Rectangular Desk Timer Block Overlay aligned precisely to desk clock */}
        <div
          role="region"
          aria-label="Focus desk timer"
          style={{
            left: `${(TIMER_X / LOGICAL_WIDTH) * 100}%`,
            top: `${(TIMER_Y / LOGICAL_HEIGHT) * 100}%`,
            width: `${(TIMER_W / LOGICAL_WIDTH) * 100}%`,
            height: `${(TIMER_H / LOGICAL_HEIGHT) * 100}%`,
          }}
          className={`absolute flex flex-col justify-between overflow-hidden rounded-[2px] border px-1.5 py-1 transition-colors sm:px-2 sm:py-1.5 ${
            isTimerFinished
              ? "border-amber-400/80 bg-amber-950/55 shadow-[0_0_20px_rgba(251,191,36,0.3)]"
              : isTimerRunning
                ? "border-teal-400/50 bg-[#061c20]/85 shadow-[0_0_16px_rgba(45,212,191,0.18)]"
                : "border-teal-300/20 bg-[#071519]/85"
          }`}
        >
          {/* Digital Countdown Display (59:59 -> 0:00) */}
          <div className="flex flex-1 items-center justify-center">
            <span
              data-testid="desk-timer-display"
              className={`font-mono text-base font-semibold leading-none tracking-wider tabular-nums sm:text-xl md:text-2xl ${
                isTimerFinished
                  ? "animate-pulse text-amber-200 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]"
                  : isTimerRunning
                    ? "text-teal-100 drop-shadow-[0_0_8px_rgba(45,212,191,0.45)]"
                    : "text-neutral-200"
              }`}
            >
              {timerDisplay}
            </span>
          </div>

          {/* Compact Start/Pause, Reset, Set Time Controls directly on the timer block */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={onTimerToggle}
              aria-label={
                isTimerRinging
                  ? "Stop alarm and restart timer"
                  : isTimerRunning
                    ? "Pause timer"
                    : "Start timer"
              }
              className={`rounded-[2px] border px-1 py-0.5 font-mono text-[8px] font-medium uppercase tracking-tight transition-colors sm:text-[9px] ${
                isTimerRunning
                  ? "border-amber-400/50 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25"
                  : "border-teal-400/50 bg-teal-400/15 text-teal-100 hover:bg-teal-400/30"
              }`}
            >
              {isTimerRunning ? "Pause" : "Start"}
            </button>

            <button
              type="button"
              onClick={onTimerReset}
              aria-label="Reset timer"
              className="rounded-[2px] border border-neutral-600/70 bg-neutral-900/70 px-1 py-0.5 font-mono text-[8px] font-medium uppercase tracking-tight text-neutral-300 transition-colors hover:border-neutral-400 hover:text-white sm:text-[9px]"
            >
              Reset
            </button>

            <button
              type="button"
              onClick={onTimerSetClick}
              aria-label="Set timer duration"
              className="rounded-[2px] border border-neutral-600/70 bg-neutral-900/70 px-1 py-0.5 font-mono text-[8px] font-medium uppercase tracking-tight text-neutral-300 transition-colors hover:border-teal-400/70 hover:text-teal-100 sm:text-[9px]"
            >
              Set
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
