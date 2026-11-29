"use client";

import { useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useModalFocusTrap } from "@/lib/ui/useModalFocusTrap";

interface BottomSheetProps {
  isOpen: boolean;
  titleId: string;
  eyebrow?: string;
  title: string;
  closeAriaLabel: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({
  isOpen,
  titleId,
  eyebrow,
  title,
  closeAriaLabel,
  onClose,
  children,
}: BottomSheetProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useModalFocusTrap(isOpen, dialogRef, closeButtonRef, onClose);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 lg:absolute lg:inset-0 z-50 flex items-end justify-center bg-[var(--ink-primary)]/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="w-full max-w-[440px] bg-[var(--bg-card)] rounded-t-[24px] px-5 pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] border border-[var(--border-emerald)] shadow-[0_-12px_36px_-12px_rgba(15,36,23,0.22)] max-h-[85%] overflow-y-auto picko-scroll"
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-[var(--border-hairline)]" aria-hidden="true" />
        <div className="flex items-start justify-between gap-3">
          <div>
            {eyebrow ? (
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--accent-accessible)] mb-0.5">
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={titleId}
              className="font-display text-[21px] leading-[26px] font-bold text-[var(--ink-primary)]"
            >
              {title}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={closeAriaLabel}
            className="min-h-12 min-w-12 -mt-2 -mr-2 inline-flex items-center justify-center rounded-[14px] text-[var(--ink-primary)] hover:bg-[var(--bg-surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-accessible)] cursor-pointer"
          >
            <X className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
