"use client";

import { useEffect, useRef } from "react";

interface PixelFocusSceneProps {
  trackTitle: string;
  isPlaying: boolean;
  isBuffering: boolean;
  onMonitorClick: () => void;
}

const LOGICAL_WIDTH = 240;
const LOGICAL_HEIGHT = 150;

// Monitor inner screen bounds on the 240x150 pixel grid
const SCREEN_X = 133;
const SCREEN_Y = 45;
const SCREEN_W = 80;
const SCREEN_H = 46;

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
  windows: Array<{ rx: number; ry: number; rw: number; color: string; blinkSeed: number }>;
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
  { x: 24, y: 27, phase: 0, color: "#fff7e6", size: 1 },
  { x: 38, y: 24, phase: 1.4, color: "#d6e9ff", size: 1 },
  { x: 52, y: 31, phase: 2.3, color: "#f8b4d9", size: 1 },
  { x: 64, y: 26, phase: 0.7, color: "#fff7e6", size: 1 },
  { x: 83, y: 29, phase: 1.9, color: "#b7f4ec", size: 1 },
  { x: 96, y: 34, phase: 3.1, color: "#fff7e6", size: 1 },
  { x: 112, y: 25, phase: 0.4, color: "#f8b4d9", size: 1 },
  { x: 121, y: 37, phase: 2.8, color: "#fff7e6", size: 2 },
  { x: 126, y: 31, phase: 1.1, color: "#d6e9ff", size: 1 },
  { x: 31, y: 42, phase: 2.1, color: "#d6e9ff", size: 1 },
  { x: 89, y: 44, phase: 0.9, color: "#f8b4d9", size: 1 },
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

  const winColors = ["#f2d9b8", "#e8be96", "#cfa088", "#fff0d9"];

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
      color: spec.front ? "#160a2c" : "#221040",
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
    // Smooth parabolic outer dome widening into flared feet
    const outerHalf = Math.pow(Math.max(v, 0.001), 0.54) * 0.94;
    // Wide curved arch cutout on the lower half
    const innerHalf =
      v > 0.56 ? Math.pow((v - 0.56) / 0.44, 0.58) * 0.57 : -1;

    for (let px = 0; px < size; px++) {
      const u = (px / (size - 1)) * 2 - 1;
      const absU = Math.abs(u);

      // Slightly round the very bottom corners of each foot
      const footRoundTrim = v > 0.92 && absU > 0.87 ? 0.08 : 0;
      const insideOuter = absU <= outerHalf - footRoundTrim;
      const outsideInner = innerHalf < 0 || absU >= innerHalf;

      if (insideOuter && outsideInner) {
        mask[py][px] = true;

        // Assign authentic 8-bit palette inspired by the Antigravity logo gradient
        const dither = (px + py) % 2 === 0;
        let color = "#2979ff";

        if (v < 0.16) {
          // Warm yellow-orange apex
          color = u > 0.06 ? "#f97316" : "#facc15";
        } else if (v < 0.44 && u < -0.08) {
          // Left shoulder: green blending into teal-blue
          if (v < 0.24) {
            color = dither ? "#84cc16" : "#34a853";
          } else if (v < 0.36) {
            color = "#34a853";
          } else {
            color = dither ? "#22c55e" : "#0ea5e9";
          }
        } else if (v < 0.44 && u > 0.06) {
          // Right shoulder: coral-red blending into indigo-blue
          if (v < 0.28) {
            color = dither ? "#fb7185" : "#ea4335";
          } else if (v < 0.37) {
            color = "#ea4335";
          } else {
            color = dither ? "#a855f7" : "#3b82f6";
          }
        } else if (v < 0.36) {
          // Center-upper transition
          color = dither ? "#38bdf8" : "#3b82f6";
        } else if (v > 0.78) {
          // Lower legs rich electric blue with subtle depth
          color = absU > outerHalf - 0.14 ? "#1d4ed8" : "#2563eb";
        } else {
          // Bright electric Antigravity blue core
          color = dither ? "#3b82f6" : "#2979ff";
        }

        // Subtle cyan monitor-light highlight on top-most rim pixels
        if (py <= 2 && glowPulse && Math.abs(u) < 0.22) {
          color = "#fde047";
        }

        colors[py][px] = color;
      }
    }
  }

  // Draw crisp 1px dark outline so sprite pops cleanly off chair & desk
  ctx.fillStyle = "#090614";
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

  // Draw colored sprite pixels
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
}: PixelFocusSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playingRef = useRef(isPlaying);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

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

      // 1. Dark night room wall
      ctx.fillStyle = "#10081f";
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Subtle dithered room wall texture on right side
      ctx.fillStyle = "#150b29";
      for (let y = 0; y < 108; y += 4) {
        for (let x = 140 + (y % 8 === 0 ? 0 : 2); x < LOGICAL_WIDTH; x += 4) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // 2. Window Sky (x: 14..134, y: 10..102)
      const wx = 14;
      const wy = 10;
      const ww = 120;
      const wh = 92;

      ctx.fillStyle = "#160a2d";
      ctx.fillRect(wx, wy, ww, 26);
      drawDitherBand(wx, wy + 26, ww, 6, "#160a2d", "#261147");
      ctx.fillStyle = "#261147";
      ctx.fillRect(wx, wy + 32, ww, 18);
      drawDitherBand(wx, wy + 50, ww, 6, "#261147", "#3b1b66");
      ctx.fillStyle = "#3b1b66";
      ctx.fillRect(wx, wy + 56, ww, 20);
      drawDitherBand(wx, wy + 76, ww, 6, "#3b1b66", "#4e247d");
      ctx.fillStyle = "#4e247d";
      ctx.fillRect(wx, wy + 82, ww, 10);

      // Twinkling stars
      for (const star of STARS) {
        const twinkle = Math.sin(frame * 0.14 + star.phase);
        if (twinkle > -0.45) {
          ctx.fillStyle = star.color;
          ctx.fillRect(star.x, star.y, star.size, star.size);
        }
      }

      // Distant soft city horizon mound
      ctx.fillStyle = "#271346";
      ctx.fillRect(wx, 86, ww, 16);

      // Pixel city skyline
      for (const b of SKYLINE) {
        const topY = 102 - b.h;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, topY, b.w, b.h);

        for (const win of b.windows) {
          // Subtle occasional window flicker
          const off =
            win.blinkSeed === 3 && Math.floor(frame / 45) % 4 === 0;
          if (!off) {
            ctx.fillStyle = win.color;
            ctx.fillRect(b.x + win.rx, topY + win.ry, win.rw, 2);
          }
        }
      }

      // Blinking red radio antenna on tallest skyscraper
      ctx.fillStyle = "#2e1a52";
      ctx.fillRect(58, 42, 1, 6);
      ctx.fillStyle = Math.floor(frame / 10) % 2 === 0 ? "#f43f5e" : "#7f1d1d";
      ctx.fillRect(58, 41, 1, 1);

      // Iconic neon rooftop signs (homage to reference pixel art)
      ctx.fillStyle = "#e11d74";
      ctx.fillRect(88, 72, 13, 6);
      ctx.fillStyle = "#fb7185";
      ctx.fillRect(90, 73, 9, 1);

      ctx.fillStyle = "#3db8a7";
      ctx.fillRect(103, 65, 6, 13);
      ctx.fillStyle = "#86efac";
      ctx.fillRect(104, 67, 1, 9);

      // 3. Animated 8-bit Rain (clipped inside window panes)
      ctx.save();
      ctx.beginPath();
      ctx.rect(wx, wy + 12, ww, wh - 12);
      ctx.clip();

      for (const drop of rain) {
        ctx.fillStyle = drop.layer === 1 ? "#9bbcf0" : "#5e72a8";
        for (let seg = 0; seg < drop.length; seg++) {
          const rx = Math.round(drop.x - seg * 0.35);
          const ry = Math.round(drop.y + seg);
          ctx.fillRect(rx, ry, 1, 1);
        }

        // Advance raindrop
        drop.y += drop.speed;
        drop.x -= drop.speed * 0.32;
        if (drop.y > 103) {
          // Tiny splash tick on sill
          ctx.fillStyle = "#b4cdf5";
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

      // 4. Window Blinds & Frame
      ctx.fillStyle = "#090514";
      ctx.fillRect(11, 7, 126, 4); // top frame
      ctx.fillRect(11, 101, 126, 4); // sill
      ctx.fillRect(11, 7, 4, 98); // left frame
      ctx.fillRect(133, 7, 4, 98); // right frame
      ctx.fillRect(72, 7, 3, 98); // center mullion

      // Subtle inner sill rim highlight
      ctx.fillStyle = "#24193d";
      ctx.fillRect(15, 101, 118, 1);

      // Venetian blinds slats at top of window
      for (let by = 11; by <= 21; by += 3) {
        ctx.fillStyle = "#17112b";
        ctx.fillRect(15, by, 118, 2);
        ctx.fillStyle = "#261d45";
        ctx.fillRect(15, by, 118, 1);
      }
      // Blind pull cord on left pane
      ctx.fillStyle = "#0b0717";
      ctx.fillRect(20, 22, 1, 56);
      ctx.fillRect(19, 54, 3, 9);

      // 5. Wall Poster (upper right)
      ctx.fillStyle = "#090512";
      ctx.fillRect(198, 10, 30, 27);
      ctx.fillStyle = "#160d2b";
      ctx.fillRect(200, 12, 26, 23);
      // Abstract retro pixel poster graphic
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(205, 16, 4, 9);
      ctx.fillRect(209, 19, 3, 5);
      ctx.fillStyle = "#db2777";
      ctx.fillRect(207, 23, 12, 4);
      ctx.fillRect(212, 17, 5, 10);
      ctx.fillStyle = "#475569";
      ctx.fillRect(205, 31, 6, 1);
      ctx.fillRect(214, 31, 6, 1);
      // Corner tape strips
      ctx.fillStyle = "#64748b";
      ctx.fillRect(197, 11, 2, 2);
      ctx.fillRect(227, 11, 2, 2);
      ctx.fillRect(227, 35, 2, 2);

      // 6. Subtle Guitar Neck silhouette left of desk (nod to ref image)
      ctx.fillStyle = "#0c0714";
      ctx.fillRect(68, 106, 6, 10);
      ctx.fillRect(70, 116, 3, 34);
      ctx.fillStyle = "#251c33";
      ctx.fillRect(69, 108, 1, 1);
      ctx.fillRect(72, 108, 1, 1);
      ctx.fillRect(69, 111, 1, 1);
      ctx.fillRect(72, 111, 1, 1);

      // 7. Desk Surface & Ambient CRT Monitor Glow
      ctx.fillStyle = "#191114";
      ctx.fillRect(78, 105, 162, 45);
      ctx.fillStyle = "#261a1f";
      ctx.fillRect(78, 105, 162, 2);
      ctx.fillStyle = "#110a0d";
      ctx.fillRect(78, 122, 162, 28);

      // Warm-cyan desk glow pool from CRT monitor
      const glowAlpha = playing
        ? 0.2 + Math.sin(frame * 0.22) * 0.04
        : 0.14;
      ctx.fillStyle = `rgba(45, 212, 191, ${glowAlpha.toFixed(3)})`;
      ctx.fillRect(118, 107, 110, 13);
      ctx.fillStyle = `rgba(125, 211, 252, ${(glowAlpha * 0.65).toFixed(3)})`;
      ctx.fillRect(128, 108, 90, 9);

      // Steaming pixel coffee mug on left side of desk
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(102, 97, 9, 9);
      ctx.fillStyle = "#94a3b8";
      ctx.fillRect(109, 97, 2, 9);
      ctx.fillRect(111, 99, 2, 5); // handle
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(103, 98, 6, 1); // coffee top
      // Animated rising pixel steam
      const steamOffset = Math.floor(frame / 6) % 4;
      ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
      ctx.fillRect(104 + (steamOffset % 2), 94 - steamOffset, 1, 2);
      ctx.fillRect(108 - (steamOffset % 2), 92 - ((steamOffset + 2) % 4), 1, 2);

      // Pixel mouse on right side of desk
      ctx.fillStyle = "#334155";
      ctx.fillRect(218, 111, 9, 6);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(219, 111, 7, 2);
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(222, 111, 1, 3);
      ctx.fillRect(221, 108, 1, 3); // mouse cord

      // 8. Retro Desktop PC Base Unit
      ctx.fillStyle = "#162038";
      ctx.fillRect(132, 97, 82, 11);
      ctx.fillStyle = "#2b3d63";
      ctx.fillRect(132, 97, 82, 2);
      ctx.fillStyle = "#0d1324";
      ctx.fillRect(148, 101, 28, 2); // floppy slot
      ctx.fillRect(182, 101, 14, 2); // vent
      // Glowing green power LED
      ctx.fillStyle = "#4ade80";
      ctx.fillRect(137, 102, 3, 2);
      // Blinking amber activity LED when playing
      ctx.fillStyle =
        playing && Math.floor(frame / 5) % 3 === 0 ? "#fbbf24" : "#78350f";
      ctx.fillRect(205, 102, 3, 2);

      // 9. Retro CRT Monitor Casing
      ctx.fillStyle = "#0c101d";
      ctx.fillRect(128, 40, 90, 57); // outer shell
      ctx.fillStyle = "#1e2942";
      ctx.fillRect(130, 42, 86, 53); // inner bezel
      ctx.fillStyle = "#33476b";
      ctx.fillRect(130, 42, 86, 1); // top bezel highlight
      ctx.fillStyle = "#0a0e1a";
      ctx.fillRect(132, 44, 82, 48); // recessed screen frame
      // Monitor status LED
      ctx.fillStyle = playing ? "#2dd4bf" : "#94a3b8";
      ctx.fillRect(211, 93, 2, 2);

      // Inner CRT Monitor Screen backdrop (overlay button sits directly over this!)
      ctx.fillStyle = "#0a4c52";
      ctx.fillRect(SCREEN_X, SCREEN_Y, SCREEN_W, SCREEN_H);
      ctx.fillStyle = "#0e646b";
      ctx.fillRect(SCREEN_X + 2, SCREEN_Y + 2, SCREEN_W - 4, SCREEN_H - 4);

      // Subtle CRT scanlines
      ctx.fillStyle = "rgba(6, 28, 32, 0.24)";
      for (let sy = SCREEN_Y; sy < SCREEN_Y + SCREEN_H; sy += 2) {
        ctx.fillRect(SCREEN_X, sy, SCREEN_W, 1);
      }

      // Subtle animated audio spectrum bars at bottom of CRT canvas when playing
      if (playing) {
        for (let bar = 0; bar < 12; bar++) {
          const h =
            2 +
            Math.floor(
              Math.abs(Math.sin(frame * 0.35 + bar * 0.9)) * 6
            );
          ctx.fillStyle = "rgba(94, 234, 212, 0.35)";
          ctx.fillRect(
            SCREEN_X + 8 + bar * 5,
            SCREEN_Y + SCREEN_H - 3 - h,
            3,
            h
          );
        }
      }

      // 10. Desk Chair & Mini 8-Bit Antigravity Logo Sitting on Chair
      const bobY = playing
        ? Math.round(Math.sin(frame * 0.35)) // rhythmic focus bob while listening
        : Math.floor(frame / 18) % 2; // calm subtle idle breath

      // Chair seat cushion & armrests behind/around the character
      ctx.fillStyle = "#0b0917";
      ctx.fillRect(150, 125, 46, 14); // chair back lower base
      ctx.fillStyle = "#191530";
      ctx.fillRect(152, 126, 42, 11); // cushion fill
      ctx.fillStyle = "#2b254f";
      ctx.fillRect(154, 126, 38, 1); // cushion highlight

      // Left & right armrests
      ctx.fillStyle = "#110e22";
      ctx.fillRect(146, 120, 6, 15);
      ctx.fillRect(194, 120, 6, 15);
      ctx.fillStyle = "#2c2650";
      ctx.fillRect(146, 120, 6, 2);
      ctx.fillRect(194, 120, 6, 2);

      // Chair post & base
      ctx.fillStyle = "#090712";
      ctx.fillRect(170, 139, 6, 11);
      ctx.fillStyle = "#1b1733";
      ctx.fillRect(171, 139, 2, 11);

      // Mini 8-bit Antigravity Logo sitting on chair, focusing on monitor!
      drawAntigravitySprite(
        ctx,
        161,
        108 + bobY,
        playing && Math.floor(frame / 8) % 2 === 0
      );

      // Subtle low chair front rim lip so character sits tucked into the chair
      ctx.fillStyle = "#141026";
      ctx.fillRect(154, 133, 38, 4);
      ctx.fillStyle = "#241f42";
      ctx.fillRect(156, 133, 34, 1);

      // Floating 8-bit music pixel notes rising near the monitor when playing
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
      // ~12 fps retro 8-bit animation cadence for crisp feel and minimal CPU usage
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
    <div className="relative w-full overflow-hidden rounded-2xl border border-neutral-200/90 bg-[#10081f] shadow-lg dark:border-neutral-800/90">
      <div className="relative aspect-[16/10] w-full select-none">
        <canvas
          ref={canvasRef}
          width={LOGICAL_WIDTH}
          height={LOGICAL_HEIGHT}
          aria-label="8-bit night study room with raining city window and mini Antigravity character focusing on a desktop monitor"
          className="pixelated block h-full w-full"
        />

        {/* Clickable Monitor Screen Hotspot aligned precisely to CRT screen */}
        <button
          type="button"
          onClick={onMonitorClick}
          aria-label={`Click monitor to pick music. Currently selected: ${trackTitle}`}
          title="Click monitor to pick music"
          style={{
            left: `${(SCREEN_X / LOGICAL_WIDTH) * 100}%`,
            top: `${(SCREEN_Y / LOGICAL_HEIGHT) * 100}%`,
            width: `${(SCREEN_W / LOGICAL_WIDTH) * 100}%`,
            height: `${(SCREEN_H / LOGICAL_HEIGHT) * 100}%`,
          }}
          className="group absolute flex flex-col justify-between overflow-hidden rounded-[2px] border border-teal-300/20 bg-teal-950/35 p-1.5 text-left transition-all duration-200 hover:border-teal-300/80 hover:bg-teal-900/35 hover:shadow-[0_0_24px_rgba(45,212,191,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 sm:p-2.5"
        >
          {/* Top CRT mini status row */}
          <div className="flex items-center justify-between gap-1 font-mono text-[8px] uppercase tracking-wider text-teal-200/90 sm:text-[10px]">
            <span className="inline-flex items-center gap-1">
              {isPlaying ? (
                <span className="inline-flex h-2 items-end gap-[1.5px]" aria-hidden="true">
                  <span className="animate-eq-1 h-full w-[2px] bg-teal-300" />
                  <span className="animate-eq-2 h-full w-[2px] bg-teal-300" />
                  <span className="animate-eq-3 h-full w-[2px] bg-teal-300" />
                </span>
              ) : (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isBuffering ? "animate-pulse bg-amber-300" : "bg-teal-300/60"
                  }`}
                />
              )}
              <span>
                {isBuffering ? "LOAD" : isPlaying ? "PLAY" : "IDLE"}
              </span>
            </span>
            <span className="text-teal-200/60 group-hover:text-teal-100">
              ♫
            </span>
          </div>

          {/* Active music title displayed directly on the monitor */}
          <div className="my-auto w-full overflow-hidden">
            {shouldScroll ? (
              <div className="animate-monitor-marquee font-mono text-[10px] font-medium text-teal-50 drop-shadow-[0_1px_4px_rgba(45,212,191,0.45)] sm:text-xs">
                <span className="pr-8">{trackTitle}</span>
                <span className="pr-8" aria-hidden="true">
                  {trackTitle}
                </span>
              </div>
            ) : (
              <p className="truncate text-center font-mono text-[10px] font-medium text-teal-50 drop-shadow-[0_1px_4px_rgba(45,212,191,0.45)] sm:text-xs">
                {trackTitle}
              </p>
            )}
          </div>

          {/* Subtle clickable monitor cue */}
          <div className="flex items-center justify-center">
            <span className="rounded bg-teal-950/60 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-wider text-teal-200/75 transition-colors group-hover:bg-teal-300/20 group-hover:text-white sm:text-[9px]">
              click monitor
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
