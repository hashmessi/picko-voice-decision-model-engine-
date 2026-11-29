"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, FileJson } from "lucide-react";
import type { CityCode } from "@/lib/transit/schema";
import type { WisprFlowPack } from "@/lib/wispr/transit-pack";
import { BottomSheet } from "./BottomSheet";

interface WisprSetupSheetProps {
  isOpen: boolean;
  cityCode: CityCode;
  pack: WisprFlowPack;
  onClose: () => void;
}

const CITY_SCOPE_TEXT: Record<CityCode | "ALL", string> = {
  MAA: "Chennai station names and Tanglish phrases",
  BLR: "Bengaluru station names and Kanglish phrases",
  ALL: "Chennai & Bengaluru station names and local phrases",
};

export function WisprSetupSheet({
  isOpen,
  cityCode,
  pack,
  onClose,
}: WisprSetupSheetProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const [exportScope, setExportScope] = useState<CityCode | "ALL">(cityCode);

  useEffect(() => {
    setExportScope(cityCode);
    setCopyState("idle");
  }, [cityCode]);

  const scopedTerms = pack.dictionary.filter((item) =>
    exportScope === "ALL" ? true : item.city === exportScope || item.city === "PAN"
  );
  const scopedSnippets = pack.snippets.filter((item) =>
    exportScope === "ALL" ? true : item.city === exportScope || item.city === "PAN"
  );

  function handleScopeChange(nextScope: CityCode | "ALL") {
    setExportScope(nextScope);
    setCopyState("idle");
  }

  async function handleCopyAllTerms() {
    const formatted = scopedTerms.map((item) => item.term).join("\n");
    try {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        setCopyState("error");
        return;
      }
      await navigator.clipboard.writeText(formatted);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2400);
    } catch {
      setCopyState("error");
    }
  }

  return (
    <BottomSheet
      isOpen={isOpen}
      titleId="wispr-pack-title"
      eyebrow="Optional Voice Pack"
      title="Wispr Flow Pro Transit Pack"
      closeAriaLabel="Close Wispr Flow Setup"
      onClose={onClose}
    >
      <p className="mt-2 text-[14px] leading-[21px] text-[var(--ink-secondary)]">
        Optional enhancement for Wispr Flow Pro users: import {CITY_SCOPE_TEXT[exportScope]} so
        local station names dictate cleanly. Built-in mic &amp; hub picker work without this pack.
      </p>

      <ol className="mt-3 space-y-1 text-[13px] leading-[19px] text-[var(--ink-secondary)] list-decimal list-inside">
        <li>Download Dictionary (CSV) and import under Wispr Flow Dictionary.</li>
        <li>Download Snippets (JSON) or copy terms for quick voice triggers.</li>
      </ol>

      <div className="mt-4 flex gap-2" role="group" aria-label="Pack export scope">
        <button
          type="button"
          aria-pressed={exportScope === cityCode}
          onClick={() => handleScopeChange(cityCode)}
          className={`flex-1 min-h-12 px-3 rounded-[10px] text-[13px] font-semibold border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] cursor-pointer ${
            exportScope === cityCode
              ? "bg-[var(--ink-primary)] text-[var(--ink-on-dark)] border-[var(--ink-primary)]"
              : "bg-[var(--bg-card)] text-[var(--ink-primary)] border-[var(--border-hairline)]"
          }`}
        >
          {cityCode} Only
        </button>
        <button
          type="button"
          aria-pressed={exportScope === "ALL"}
          onClick={() => handleScopeChange("ALL")}
          className={`flex-1 min-h-12 px-3 rounded-[10px] text-[13px] font-semibold border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink-primary)] cursor-pointer ${
            exportScope === "ALL"
              ? "bg-[var(--ink-primary)] text-[var(--ink-on-dark)] border-[var(--ink-primary)]"
              : "bg-[var(--bg-card)] text-[var(--ink-primary)] border-[var(--border-hairline)]"
          }`}
        >
          All Cities (MAA + BLR)
        </button>
      </div>

      <div className="mt-4 rounded-[10px] bg-[var(--bg-ground)] border border-[var(--border-hairline)] p-4 space-y-3">
        <div className="flex items-center justify-between text-[13px]">
          <span className="font-semibold text-[var(--ink-primary)]">
            {exportScope === "ALL" ? "All India Terms" : `${exportScope} Terms`}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-accessible)] font-semibold tabular-metrics">
            <span
              className="h-1.5 w-1.5 rounded-full bg-[var(--accent-signal)]"
              aria-hidden="true"
            />
            {scopedTerms.length} terms · {scopedSnippets.length} snippets
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {scopedTerms.slice(0, 4).map((entry) => (
            <span
              key={`${entry.city}-${entry.term}`}
              className="inline-flex items-center px-2.5 py-1 bg-[var(--bg-card)] text-[var(--ink-primary)] text-[12px] font-medium rounded-[4px] border border-[var(--border-hairline)]"
            >
              {entry.term}
            </span>
          ))}
          {scopedTerms.length > 4 ? (
            <span className="inline-flex items-center px-2.5 py-1 bg-[var(--bg-card)] text-[var(--ink-muted)] text-[12px] font-medium rounded-[4px] border border-[var(--border-hairline)] tabular-metrics">
              +{scopedTerms.length - 4} more
            </span>
          ) : null}
        </div>

        {scopedSnippets[0] ? (
          <div className="pt-2 border-t border-[var(--border-hairline)]">
            <p className="text-[12px] font-medium text-[var(--ink-muted)]">
              Sample Snippet:{" "}
              <span className="text-[var(--ink-primary)] font-semibold">
                &ldquo;{scopedSnippets[0].trigger}&rdquo;
              </span>
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)] leading-[19px]">
              {scopedSnippets[0].expansion}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-5 space-y-2.5">
        <a
          href={`/api/wispr-pack?format=csv&city=${exportScope}`}
          download="picko-india-transit-dictionary.csv"
          className="w-full min-h-12 btn-tactile-green text-[15px] font-bold rounded-[14px] flex items-center justify-center gap-2"
        >
          <Download className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          <span>Download Dictionary (CSV)</span>
        </a>

        <a
          href={`/api/wispr-pack?format=json&city=${exportScope}`}
          download="picko-india-transit-snippets.json"
          className="w-full min-h-12 btn-tactile-white text-[15px] font-bold rounded-[14px] flex items-center justify-center gap-2"
        >
          <FileJson className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          <span>Download Snippets (JSON)</span>
        </a>

        <button
          type="button"
          onClick={handleCopyAllTerms}
          className="w-full min-h-12 btn-tactile-white text-[15px] font-bold rounded-[14px] flex items-center justify-center gap-2 cursor-pointer"
        >
          {copyState === "copied" ? (
            <>
              <Check
                className="h-4 w-4 text-[var(--accent-accessible)]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-[var(--accent-accessible)] font-semibold">
                Copied {scopedTerms.length} Terms
              </span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Copy All Terms</span>
            </>
          )}
        </button>

        {copyState === "error" ? (
          <p
            role="alert"
            className="text-[13px] text-[var(--alert-ink)] bg-[var(--alert-bg)] px-3 py-2 rounded-[4px]"
          >
            Clipboard access unavailable in this browser context. Use the CSV download above.
          </p>
        ) : null}
      </div>
    </BottomSheet>
  );
}
