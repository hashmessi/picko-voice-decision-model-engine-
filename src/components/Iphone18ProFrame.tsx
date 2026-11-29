"use client";

import type { ReactNode } from "react";
import { Wifi } from "lucide-react";

interface Iphone18ProFrameProps {
  children: ReactNode;
}

/**
 * Desktop-only Flutter-style curved iPhone 18 Pro outer chassis (`lg:` and above).
 * On real mobile viewports (`< lg`), renders children full-bleed without bezel chrome.
 */
export function Iphone18ProFrame({ children }: Iphone18ProFrameProps) {
  return (
    <div className="w-full flex flex-col items-center">
      <p className="hidden lg:block mb-2 text-[14px] font-bold text-[var(--ink-secondary)]">
        Live Functioning App
      </p>

      <div className="w-full lg:w-[406px] lg:rounded-[56px] lg:p-[11px] lg:bg-gradient-to-b lg:from-[#2c312e] lg:via-[#141916] lg:to-[#242a26] lg:shadow-[0_28px_60px_-18px_rgba(15,36,23,0.34),0_0_0_1px_rgba(255,255,255,0.22)_inset] lg:relative">
        <span
          aria-hidden="true"
          className="hidden lg:block absolute -left-[3px] top-[128px] h-7 w-[3px] rounded-l-full bg-[#3a423d]"
        />
        <span
          aria-hidden="true"
          className="hidden lg:block absolute -left-[3px] top-[172px] h-12 w-[3px] rounded-l-full bg-[#3a423d]"
        />
        <span
          aria-hidden="true"
          className="hidden lg:block absolute -left-[3px] top-[232px] h-12 w-[3px] rounded-l-full bg-[#3a423d]"
        />
        <span
          aria-hidden="true"
          className="hidden lg:block absolute -right-[3px] top-[192px] h-16 w-[3px] rounded-r-full bg-[#3a423d]"
        />

        <div className="w-full min-h-dvh lg:min-h-0 lg:h-[768px] lg:rounded-[45px] lg:bg-[var(--bg-card)] lg:border lg:border-black/15 lg:overflow-hidden lg:flex lg:flex-col lg:relative">
          <div
            aria-hidden="true"
            className="hidden lg:flex items-center justify-between px-7 pt-3 pb-1.5 bg-[var(--bg-card)] shrink-0 select-none z-20"
          >
            <span className="text-[13px] font-bold tracking-tight text-[var(--ink-primary)] tabular-metrics">
              9:41
            </span>

            <div className="h-[26px] w-[104px] rounded-full bg-[#0d110e] flex items-center justify-end px-2.5 shadow-inner">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1a2920] ring-1 ring-[#2a4534]" />
            </div>

            <div className="flex items-center gap-1.5 text-[var(--ink-primary)]">
              <div className="flex items-end gap-[2px] h-3">
                <span className="w-[2.5px] h-1.5 rounded-[1px] bg-current" />
                <span className="w-[2.5px] h-2 rounded-[1px] bg-current" />
                <span className="w-[2.5px] h-2.5 rounded-[1px] bg-current" />
                <span className="w-[2.5px] h-3 rounded-[1px] bg-current" />
              </div>
              <Wifi className="h-3.5 w-3.5" strokeWidth={2.4} />
              <div className="w-5 h-2.5 rounded-[3px] border border-current p-[1.5px] flex items-center">
                <div className="h-full w-full rounded-[1px] bg-[var(--accent-signal)]" />
              </div>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto picko-scroll bg-[var(--bg-ground)] lg:bg-[var(--bg-card)] flex flex-col">
            {children}
          </div>

          <div
            aria-hidden="true"
            className="hidden lg:flex justify-center py-2 bg-[var(--bg-card)] shrink-0"
          >
            <span className="h-1 w-28 rounded-full bg-[var(--ink-primary)]/20" />
          </div>
        </div>
      </div>
    </div>
  );
}
