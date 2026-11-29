"use client";

import { CheckCircle2, Mic, Route, ShieldAlert } from "lucide-react";
import { KolamCorner } from "./KolamArt";

interface DesktopShowcasePanelProps {
  onOpenGuide?: () => void;
}

export function DesktopShowcasePanel({ onOpenGuide }: DesktopShowcasePanelProps) {
  return (
    <aside
      aria-label="Picko India Transit Showcase"
      className="hidden lg:flex flex-col gap-5 w-full"
    >
      <div className="flex items-center justify-between px-1">
        <p className="text-[14px] font-bold text-[var(--ink-secondary)]">
          Traditional Indian White/Green Design
        </p>
        {onOpenGuide ? (
          <button
            type="button"
            onClick={onOpenGuide}
            className="text-[13.5px] font-bold text-[var(--accent-accessible)] hover:underline cursor-pointer"
          >
            Replay App Guide &rarr;
          </button>
        ) : null}
      </div>

      {/* Card 1: Everyday Access For All + Unboxed Indian Transit Quartet + 1-2-3 Step Pills (Comp 3) */}
      <section className="relative overflow-hidden rounded-[22px] bg-[var(--bg-card)] border-2 border-[var(--accent-signal)]/75 p-6 shadow-[0_14px_34px_-16px_rgba(7,181,59,0.2)]">
        <KolamCorner position="tl" className="absolute top-1 left-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="tr" className="absolute top-1 right-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="bl" className="absolute bottom-1 left-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="br" className="absolute bottom-1 right-1 w-16 h-16 text-[var(--accent-accessible)]/65" />

        <div className="relative z-10 text-center px-3">
          <h2 className="font-display text-[25px] leading-[30px] font-bold text-[var(--ink-primary)]">
            Everyday Access For All
          </h2>

          {/* Unboxed Bespoke Indian Transit Illustrations directly on pure white */}
          <div className="mt-4 grid grid-cols-4 gap-2 items-end">
            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/metro-train.jpg"
                alt="CMRL and Namma Metro electric train"
                className="h-20 w-24 object-contain mix-blend-multiply"
              />
              <span className="mt-1 text-[12px] font-bold text-[var(--ink-primary)]">
                Metro Rail
              </span>
            </div>
            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/city-bus.jpg"
                alt="MTC and BMTC green urban transit bus"
                className="h-20 w-24 object-contain mix-blend-multiply"
              />
              <span className="mt-1 text-[12px] font-bold text-[var(--ink-primary)]">
                City Bus
              </span>
            </div>
            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/rapido-bike.jpg"
                alt="Amber and emerald motorbike taxi"
                className="h-20 w-24 object-contain mix-blend-multiply"
              />
              <span className="mt-1 inline-flex items-center gap-1 text-[12px] font-bold text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded-full">
                Bike Taxi
              </span>
            </div>
            <div className="flex flex-col items-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/illustrations/auto-rickshaw.jpg"
                alt="Indian green and yellow auto-rickshaw"
                className="h-20 w-24 object-contain mix-blend-multiply"
              />
              <span className="mt-1 text-[12px] font-bold text-[var(--ink-primary)]">
                Auto
              </span>
            </div>
          </div>

          <p className="mt-4 text-[14px] font-bold text-[var(--ink-primary)]">
            How Picko Works
          </p>

          {/* Comp 3 Clean Horizontal 3-Step Pill Chips */}
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--accent-signal)] px-3.5 py-1.5 text-[13px] font-bold text-[var(--ink-primary)] shadow-[0_2px_0_var(--border-emerald)]">
              <Mic className="h-3.5 w-3.5 text-[var(--accent-accessible)]" strokeWidth={2.4} aria-hidden="true" />
              1. Speak
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--accent-signal)] px-3.5 py-1.5 text-[13px] font-bold text-[var(--ink-primary)] shadow-[0_2px_0_var(--border-emerald)]">
              <Route className="h-3.5 w-3.5 text-[var(--accent-accessible)]" strokeWidth={2.4} aria-hidden="true" />
              2. Route
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] border border-[var(--accent-signal)] px-3.5 py-1.5 text-[13px] font-bold text-[var(--ink-primary)] shadow-[0_2px_0_var(--border-emerald)]">
              <ShieldAlert className="h-3.5 w-3.5 text-[var(--accent-accessible)]" strokeWidth={2.4} aria-hidden="true" />
              3. Go
            </span>
          </div>
        </div>
      </section>

      {/* Card 2: Comp 3 Centered Quote + Full-Width Emerald Benefit Strips */}
      <section className="relative overflow-hidden rounded-[22px] bg-[var(--bg-card)] border-2 border-[var(--accent-signal)]/75 p-6 shadow-[0_14px_34px_-16px_rgba(7,181,59,0.2)]">
        <KolamCorner position="tl" className="absolute top-1 left-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="tr" className="absolute top-1 right-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="bl" className="absolute bottom-1 left-1 w-16 h-16 text-[var(--accent-accessible)]/65" />
        <KolamCorner position="br" className="absolute bottom-1 right-1 w-16 h-16 text-[var(--accent-accessible)]/65" />

        <div className="relative z-10 text-center px-3 space-y-3">
          <h2 className="font-display text-[23px] leading-[29px] font-bold text-[var(--ink-primary)] text-balance">
            &ldquo;Speak your destination, let Picko map the best move!&rdquo;
          </h2>

          <div className="space-y-2 text-left pt-1">
            {[
              "Speak Tamil, Tanglish, Kannada, Hindi",
              "Instant Metro + Rapido savings",
              "30-min live street alerts",
            ].map((point) => (
              <div
                key={point}
                className="flex items-center gap-2.5 rounded-[12px] bg-[var(--bg-surface)] px-3.5 py-2 text-[13.5px] font-semibold text-[var(--ink-primary)]"
              >
                <CheckCircle2
                  className="h-4 w-4 text-[var(--accent-accessible)] shrink-0"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </aside>
  );
}
