import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { Bar, Pill } from "@/components/domain/primitives";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import heroHologram from "@/assets/hero-hologram.webp";
import type { DnaDimension } from "@/domain/types";

/**
 * "Body scan → Fitness DNA" visual (gold-only identity).
 *
 * The same golden hologram used in the hero is re-read here as a lab scan:
 * a sweeping scan line + callouts that connect each core DNA dimension to the
 * body region that drives it (mobility→shoulder, strength→hip, power→knee…).
 * Hovering/focusing a dimension (list or callout) highlights its marker and
 * insight; otherwise the scan auto-cycles (disabled for reduced-motion users).
 */

const ANATOMY: Record<string, { x: number; y: number; point: string }> = {
  strength: { x: 49, y: 47, point: "HIP" },
  power: { x: 56, y: 67, point: "KNEE" },
  engine: { x: 54, y: 38, point: "TORSO" },
  mobility: { x: 50, y: 26, point: "SHOULDER" },
  recovery: { x: 56, y: 14, point: "HEAD" },
  consistency: { x: 34, y: 87, point: "FOOTSTRIKE" },
};

const CORE_ORDER = ["strength", "power", "engine", "mobility", "recovery", "consistency"];

export function FitnessDnaScan({
  dimensions,
  archetype,
  archetypeEn,
  strengths,
  intro,
}: {
  dimensions: DnaDimension[];
  archetype: string;
  archetypeEn: string;
  strengths: string[];
  intro?: ReactNode;
}) {
  const core = CORE_ORDER.map((id) => dimensions.find((d) => d.id === id)).filter(
    (d): d is DnaDimension => Boolean(d),
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const active = core[activeIndex] ?? core[0];

  useEffect(() => {
    if (paused || core.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setActiveIndex((i) => (i + 1) % core.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [paused, core.length]);

  if (!active) return null;
  const activeSpot = ANATOMY[active.id];

  return (
    <div
      className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* Right column (RTL first): intro + interactive dimension list */}
      <div>
        {intro}
        <div className="mt-7 space-y-2" role="group" aria-label="ابعاد Fitness DNA">
          {core.map((d, i) => {
            const isActive = i === activeIndex;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={isActive}
                onMouseEnter={() => setActiveIndex(i)}
                onFocus={() => setActiveIndex(i)}
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "w-full rounded-md border px-3.5 py-2.5 text-start transition-all duration-300",
                  isActive
                    ? "border-[oklch(0.85_0.16_70/45%)] bg-[oklch(0.72_0.19_45/10%)] shadow-[0_0_18px_-6px_oklch(0.72_0.19_45/60%)]"
                    : "border-transparent hover:border-border hover:bg-card/60",
                )}
              >
                <span className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold">
                    {d.label}{" "}
                    <span className="font-display font-medium text-muted-foreground">
                      {d.labelEn}
                    </span>
                  </span>
                  <span
                    className={cn("num font-bold", isActive ? "text-[oklch(0.85_0.16_70)]" : "")}
                  >
                    {d.score}
                  </span>
                </span>
                <Bar value={d.score / 100} height={5} />
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="font-display text-[10px] font-bold tracking-[0.2em] text-muted-foreground">
            ARCHETYPE
          </span>
          <span className="text-sm font-extrabold">{archetype}</span>
          <span className="font-display text-sm font-bold text-primary">{archetypeEn}</span>
          {strengths.map((s) => (
            <Pill key={s} color="var(--success)">
              {s}
            </Pill>
          ))}
        </div>

        <Button asChild variant="outline" className="mt-7">
          <Link to="/athlete/fitness-dna">
            مشاهده Fitness DNA نمونه <ArrowLeft />
          </Link>
        </Button>
      </div>

      {/* Left column: the scan itself */}
      <div>
        <div
          className="relative overflow-hidden rounded-lg border border-[oklch(0.85_0.16_70/20%)] bg-[oklch(0.10_0.02_60)] shadow-card"
          role="img"
          aria-label={`اسکن طلایی بدن ورزشکار — بُعد فعال: ${active.label} با امتیاز ${active.score}؛ ${active.insight}`}
        >
          <div
            aria-hidden
            className="hologram-glow absolute inset-[10%] rounded-full bg-[radial-gradient(closest-side,oklch(0.72_0.19_45/20%),transparent_72%)] blur-2xl"
          />
          <div className="relative aspect-[560/496] w-full">
            <img
              src={heroHologram}
              alt=""
              width={560}
              height={496}
              loading="lazy"
              decoding="async"
              className="hologram-bob size-full object-cover mix-blend-screen"
            />

            {/* Sweeping scan line */}
            <div aria-hidden className="pointer-events-none absolute inset-x-[6%] top-0 h-full">
              <span className="hologram-scan absolute inset-x-0 h-px bg-gradient-to-l from-transparent via-[oklch(0.85_0.16_70/80%)] to-transparent shadow-[0_0_12px_2px_oklch(0.72_0.19_45/40%)]" />
            </div>

            {/* Callouts: label chip on the left margin → connector → anatomical point */}
            {core.map((d, i) => {
              const spot = ANATOMY[d.id];
              if (!spot) return null;
              const isActive = i === activeIndex;
              return (
                <div key={d.id} aria-hidden={false}>
                  <span
                    aria-hidden
                    className={cn(
                      "absolute h-px -translate-y-1/2 bg-gradient-to-r transition-all duration-500",
                      isActive
                        ? "from-[oklch(0.85_0.16_70/90%)] to-[oklch(0.85_0.16_70/40%)]"
                        : "from-[oklch(0.85_0.16_70/35%)] to-[oklch(0.85_0.16_70/15%)]",
                    )}
                    style={{
                      top: `${spot.y}%`,
                      left: "29%",
                      width: `${Math.max(spot.x - 29, 3)}%`,
                    }}
                  />
                  <button
                    type="button"
                    aria-label={`${d.label} (${d.labelEn}): امتیاز ${d.score}`}
                    aria-pressed={isActive}
                    onMouseEnter={() => setActiveIndex(i)}
                    onFocus={() => setActiveIndex(i)}
                    onClick={() => setActiveIndex(i)}
                    className={cn(
                      "absolute left-[3%] z-10 w-[26%] min-w-[74px] max-w-[122px] -translate-y-1/2 rounded-md border px-2 py-1.5 text-start backdrop-blur-md transition-all duration-300",
                      isActive
                        ? "border-[oklch(0.85_0.16_70/70%)] bg-black/75 shadow-[0_0_16px_-2px_oklch(0.72_0.19_45/70%)]"
                        : "border-white/12 bg-black/55 hover:border-[oklch(0.85_0.16_70/40%)]",
                    )}
                    style={{ top: `${spot.y}%` }}
                  >
                    <span className="flex items-baseline justify-between gap-1">
                      <span
                        className={cn(
                          "text-[11px] font-extrabold leading-none sm:text-xs",
                          isActive && "text-[oklch(0.88_0.16_75)]",
                        )}
                      >
                        {d.label}
                      </span>
                      <span
                        className={cn(
                          "num text-[11px] font-bold leading-none sm:text-xs",
                          isActive ? "text-[oklch(0.88_0.16_75)]" : "text-muted-foreground",
                        )}
                      >
                        {d.score}
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="font-display mt-1 hidden text-left text-[8px] font-bold tracking-[0.18em] text-muted-foreground sm:block"
                    >
                      {spot.point}
                    </span>
                  </button>
                  <span
                    aria-hidden
                    className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                  >
                    {isActive && (
                      <span className="hologram-ring absolute inset-0 rounded-full border border-[oklch(0.85_0.16_70/90%)]" />
                    )}
                    <span
                      className={cn(
                        "relative block rounded-full bg-[oklch(0.88_0.16_75)] transition-all duration-300",
                        isActive
                          ? "size-2.5 shadow-[0_0_12px_3px_oklch(0.72_0.19_45/80%)]"
                          : "size-1.5 shadow-[0_0_7px_1px_oklch(0.72_0.19_45/60%)]",
                      )}
                    />
                  </span>
                </div>
              );
            })}

            {/* HUD corner tag */}
            <div
              aria-hidden
              className="absolute right-3 top-3 flex items-center gap-2 rounded-md border border-[oklch(0.85_0.16_70/25%)] bg-black/60 px-2.5 py-1.5 backdrop-blur-md"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-[oklch(0.82_0.16_70)] opacity-70" />
                <span className="relative inline-flex size-2 rounded-full bg-[oklch(0.82_0.16_70)]" />
              </span>
              <span
                dir="ltr"
                className="font-display text-[10px] font-bold tracking-[0.2em] text-[oklch(0.88_0.16_75)]"
              >
                BODY SCAN · DNA
              </span>
            </div>
          </div>

          {/* Insight strip synced to the active dimension */}
          <div className="relative flex items-center justify-between gap-4 border-t border-[oklch(0.85_0.16_70/18%)] bg-black/55 px-4 py-3 backdrop-blur-md">
            <div className="min-w-0">
              <div className="text-xs font-bold">
                {active.label}
                <span
                  dir="ltr"
                  className="font-display ms-2 text-[10px] tracking-[0.18em] text-muted-foreground"
                >
                  {activeSpot?.point}
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{active.insight}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="text-[11px] text-muted-foreground">
                صدک <span className="num font-bold text-foreground">{active.percentile}</span>
              </span>
              <span
                className={cn("num text-lg font-black leading-none text-[oklch(0.85_0.16_70)]")}
              >
                {active.score}
              </span>
            </div>
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] text-muted-foreground">
          داده نمایشی — اسکن بدن، ورودی مستقیم برنامه‌ریزی است؛ نه یک امتیاز تزئینی.
        </p>
      </div>
    </div>
  );
}
