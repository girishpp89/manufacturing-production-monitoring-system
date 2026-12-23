"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import type { TourStep } from "@/lib/onboarding";

/*
 * One step of the guided tour: a modal <dialog> covering the viewport (the page behind is
 * inert: shown, not operated). Inside it, a spotlight box sits over the step's target, its huge
 * box-shadow dims everything else, and the step card is placed next to the target. A step
 * whose target is missing or hidden at this width gets a centred card over a full scrim, so
 * the tour never breaks. Escape skips the tour; the arrow keys move between steps.
 */

const GAP = 12; // between target and card
const MARGIN = 16; // from the viewport edge
const PAD = 6; // spotlight padding around the target
const CARD_MAX_WIDTH = 360;

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** First match that is actually rendered (the same selector can match hidden responsive copies). */
function findTarget(selector: string | null): HTMLElement | null {
  if (!selector) return null;
  return (
    [...document.querySelectorAll<HTMLElement>(selector)].find((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    }) ?? null
  );
}

function toRect(element: HTMLElement): Rect {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
}

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** Below, above, right, left of the target, else docked at the bottom of the viewport. */
function placeCard(target: Rect | null, card: { width: number; height: number }, viewport: { width: number; height: number }): CSSProperties {
  const { width: vw, height: vh } = viewport;
  if (!target) {
    return { left: (vw - card.width) / 2, top: Math.max(MARGIN, (vh - card.height) / 2) };
  }
  const bottom = target.top + target.height;
  const right = target.left + target.width;
  const alignedLeft = clamp(target.left, MARGIN, vw - MARGIN - card.width);
  const alignedTop = clamp(target.top, MARGIN, vh - MARGIN - card.height);

  if (bottom + PAD + GAP + card.height <= vh - MARGIN) return { left: alignedLeft, top: bottom + PAD + GAP };
  if (target.top - PAD - GAP - card.height >= MARGIN) return { left: alignedLeft, top: target.top - PAD - GAP - card.height };
  if (right + PAD + GAP + card.width <= vw - MARGIN) return { left: right + PAD + GAP, top: alignedTop };
  if (target.left - PAD - GAP - card.width >= MARGIN) return { left: target.left - PAD - GAP - card.width, top: alignedTop };
  return { left: (vw - card.width) / 2, top: vh - MARGIN - card.height };
}

interface TourCardProps {
  step: TourStep;
  /** Zero-based position of `step`, and the number of steps. */
  index: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
  onSkip: () => void;
}

export function TourCard({ step, index, total, onBack, onNext, onSkip }: TourCardProps) {
  const last = index === total - 1;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const counterId = useId();
  const bodyId = useId();

  // Measured layout; null until the first measurement. Until then the card is transparent (not
  // hidden, so its title can still take focus).
  const [layout, setLayout] = useState<{ target: Rect | null; card: { width: number; height: number }; viewport: { width: number; height: number } } | null>(null);

  // Layout effect, declared first: the dialog must be open before the step effect focuses its title.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  // Each step: bring the target into view, then follow it on scroll/resize.
  useLayoutEffect(() => {
    const target = findTarget(step.target);
    if (target) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const tall = target.getBoundingClientRect().height > window.innerHeight * 0.6;
      target.scrollIntoView({ block: tall ? "start" : "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
    }
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const card = cardRef.current;
        setLayout({
          target: target?.isConnected ? toRect(target) : null,
          card: { width: card?.offsetWidth ?? CARD_MAX_WIDTH, height: card?.offsetHeight ?? 200 },
          viewport: { width: window.innerWidth, height: window.innerHeight },
        });
      });
    };
    measure();
    window.addEventListener("scroll", measure, { capture: true, passive: true });
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", measure, { capture: true });
      window.removeEventListener("resize", measure);
    };
  }, [step.target, index]);

  // Passive effect: it runs after the welcome dialog's cleanup, which restores focus to the page
  // when the tour starts from it; focusing here wins, so the step title is read first.
  useEffect(() => {
    titleRef.current?.focus();
  }, [index]);

  const target = layout?.target ?? null;
  const cardStyle: CSSProperties = layout ? placeCard(target, layout.card, layout.viewport) : { left: MARGIN, top: MARGIN, opacity: 0 };

  return (
    <dialog
      ref={dialogRef}
      data-tour-dialog
      aria-labelledby={`${counterId} ${titleId}`}
      aria-describedby={bodyId}
      className="fixed inset-0 m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden border-0 bg-transparent p-0 backdrop:bg-transparent"
      onCancel={(event) => {
        event.preventDefault();
        onSkip();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          onNext();
        } else if (event.key === "ArrowLeft" && index > 0) {
          event.preventDefault();
          onBack();
        }
      }}
    >
      {target ? (
        <div
          aria-hidden="true"
          data-tour-spotlight
          className="tour-motion pointer-events-none fixed rounded-card ring-2 ring-primary ring-offset-2 ring-offset-surface"
          style={{
            top: target.top - PAD,
            left: target.left - PAD,
            width: target.width + PAD * 2,
            height: target.height + PAD * 2,
            boxShadow: "0 0 0 200vmax var(--color-scrim)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-scrim" />
      )}

      <div
        ref={cardRef}
        data-tour-card
        className="tour-motion fixed flex w-[min(22.5rem,calc(100vw-2rem))] flex-col gap-3 rounded-card border border-border bg-surface p-4 text-on-surface shadow-overlay md:p-5"
        style={cardStyle}
      >
        <p id={counterId} className="text-caption font-medium text-primary">
          Step {index + 1} of {total}
        </p>
        <h2 ref={titleRef} id={titleId} tabIndex={-1} className="-mt-2 text-card text-on-surface focus:outline-none">
          {step.title}
        </h2>
        <p id={bodyId} className="text-body text-on-surface-secondary">
          {step.body}
        </p>
        <div aria-hidden="true" className="flex gap-1">
          {Array.from({ length: total }, (_, dot) => (
            <span key={dot} className={`h-1 flex-1 rounded-full ${dot <= index ? "bg-primary" : "bg-border"}`} />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {last ? (
            <span className="mr-auto" />
          ) : (
            <Button variant="ghost" onClick={onSkip} className="-ml-2 mr-auto">
              Skip tour
            </Button>
          )}
          <Button onClick={onBack} disabled={index === 0}>
            Back
          </Button>
          <Button variant="primary" onClick={onNext}>
            {last ? "Finish" : "Next"}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
