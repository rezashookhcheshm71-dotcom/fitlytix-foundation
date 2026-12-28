import { useEffect, useRef } from "react";
import heroHologram from "@/assets/hero-hologram.webp";
import { cn } from "@/lib/utils";

/**
 * Golden holographic human used in the FitLytix homepage hero.
 *
 * Performance/accessibility notes (see hero spec §8):
 * - The <img> itself is the static fallback — the hero looks right with JS off.
 * - Particles, scan line and joint rings are pure CSS (GPU-friendly transforms/opacity).
 * - Pointer parallax is skipped entirely for `prefers-reduced-motion` and touch devices.
 * - The parallax listener is passive and only writes a transform on the figure wrapper.
 */

const PARTICLES = Array.from({ length: 26 }, (_, i) => {
  const seed = (i * 37 + 13) % 100;
  return {
    left: `${(seed * 0.97 + i * 3.1) % 96}%`,
    top: `${18 + ((i * 29) % 68)}%`,
    size: 2 + (i % 3),
    delay: `${(i * 0.9) % 9}s`,
    duration: `${7 + (i % 5) * 1.8}s`,
  };
});

const JOINTS = [
  { label: "SHOULDER", left: "50%", top: "25%", labeled: true },
  { label: "HIP", left: "48%", top: "46%", labeled: true },
  { label: "ELBOW", left: "57.5%", top: "53%", labeled: false },
  { label: "KNEE", left: "56%", top: "67%", labeled: true },
  { label: "ANKLE", left: "60%", top: "88%", labeled: false },
] as const;

export function HeroHologramVisual({ className }: { className?: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const figure = figureRef.current;
    if (!frame || !figure) return;

    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reducedMotion) return;

    let raf = 0;
    const onMove = (event: PointerEvent) => {
      const rect = frame.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        figure.style.transform = `translate3d(${(x * 14).toFixed(1)}px, ${(y * 10).toFixed(1)}px, 0)`;
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      figure.style.transform = "";
    };

    frame.addEventListener("pointermove", onMove, { passive: true });
    frame.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={frameRef}
      role="img"
      aria-label="نمایش هولوگرافیک طلایی بدن انسان در حال راه‌رفتن، با نشانگرهای ردیابی مفاصل و ذرات نور"
      className={cn(
        "relative mx-auto w-full max-w-[560px] animate-rise [animation-delay:150ms]",
        className,
      )}
    >
      {/* Lab frame corners */}
      <span
        aria-hidden
        className="pointer-events-none absolute -left-2 -top-2 z-20 size-7 border-l-2 border-t-2 border-primary/50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -right-2 -top-2 z-20 size-7 border-r-2 border-t-2 border-primary/50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-2 -left-2 z-20 size-7 border-b-2 border-l-2 border-primary/50"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-2 -right-2 z-20 size-7 border-b-2 border-r-2 border-primary/50"
      />

      {/* Controlled golden bloom behind the figure (kept subtle so anatomy stays readable) */}
      <div
        aria-hidden
        className="hologram-glow absolute inset-[8%] rounded-full bg-[radial-gradient(closest-side,oklch(0.72_0.19_45/22%),transparent_72%)] blur-2xl"
      />

      <div className="relative aspect-[560/496] w-full overflow-hidden">
        <div ref={figureRef} className="absolute inset-0 will-change-transform">
          <img
            src={heroHologram}
            alt=""
            width={560}
            height={496}
            fetchPriority="high"
            decoding="async"
            className="hologram-bob size-full object-cover mix-blend-screen"
          />
        </div>

        {/* Floating golden particles */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {PARTICLES.map((p, i) => (
            <span
              key={i}
              className="hologram-particle absolute rounded-full bg-[oklch(0.82_0.15_65)] shadow-[0_0_8px_1px_oklch(0.72_0.19_45/70%)]"
              style={{
                left: p.left,
                top: p.top,
                width: p.size,
                height: p.size,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>

        {/* Analysis scan line sweeping the body */}
        <div aria-hidden className="pointer-events-none absolute inset-x-[8%] top-0 h-full">
          <span className="hologram-scan absolute inset-x-0 h-px bg-gradient-to-l from-transparent via-[oklch(0.85_0.16_70/85%)] to-transparent shadow-[0_0_12px_2px_oklch(0.72_0.19_45/45%)]" />
        </div>

        {/* Joint tracking markers (positions matched to the walking pose in the artwork) */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {JOINTS.map((joint) => (
            <span
              key={joint.label}
              className="absolute -translate-x-1/2 -translate-y-1/2"
              style={{ left: joint.left, top: joint.top }}
            >
              <span className="hologram-ring absolute inset-0 rounded-full border border-[oklch(0.85_0.16_70/80%)]" />
              <span className="relative block size-1.5 rounded-full bg-[oklch(0.88_0.16_75)] shadow-[0_0_8px_2px_oklch(0.72_0.19_45/70%)]" />
              {joint.labeled && (
                <span
                  dir="ltr"
                  className="font-display absolute left-3 top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-sm border border-[oklch(0.85_0.16_70/30%)] bg-black/55 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.18em] text-[oklch(0.85_0.16_70)] backdrop-blur-sm sm:block"
                >
                  {joint.label}
                </span>
              )}
            </span>
          ))}
        </div>

        {/* Reflective floor line */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-[6%] bottom-[4.5%] h-px bg-gradient-to-l from-transparent via-[oklch(0.72_0.19_45/50%)] to-transparent"
        />
      </div>

      {/* Scientific HUD chips */}
      <div
        aria-hidden
        className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-md border border-[oklch(0.85_0.16_70/25%)] bg-black/60 px-2.5 py-1.5 backdrop-blur-md"
      >
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-[oklch(0.82_0.16_70)] opacity-70" />
          <span className="relative inline-flex size-2 rounded-full bg-[oklch(0.82_0.16_70)]" />
        </span>
        <span
          dir="ltr"
          className="font-display text-[10px] font-bold tracking-[0.2em] text-[oklch(0.88_0.16_75)]"
        >
          GAIT CYCLE · LIVE
        </span>
      </div>

      <div
        aria-hidden
        dir="ltr"
        className="absolute bottom-3 right-3 z-20 rounded-md border border-border/70 bg-black/60 px-2.5 py-1.5 text-left backdrop-blur-md"
      >
        <div className="font-display text-[10px] font-bold tracking-[0.22em] text-foreground">
          FITLYTIX
        </div>
        <div className="font-display text-[8px] tracking-[0.18em] text-muted-foreground">
          TRAIN SMARTER. PERFORM BETTER.
        </div>
      </div>
    </div>
  );
}
