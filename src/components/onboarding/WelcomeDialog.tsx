"use client";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { TOUR_STEPS } from "@/lib/onboarding";

interface WelcomeDialogProps {
  open: boolean;
  onStart: () => void;
  /** "Not now", Escape or ×: the welcome isn't shown again; Help still starts the tour. */
  onDismiss: () => void;
}

export function WelcomeDialog({ open, onStart, onDismiss }: WelcomeDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onDismiss}
      title="Welcome to ProdMon OS"
      description="Supervisor Console · fictional demo data"
      closeLabel="Close welcome"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={onDismiss}>Not now</Button>
          <Button variant="primary" icon="arrowForward" iconPosition="end" onClick={onStart}>
            Start tour
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3 text-body text-on-surface-secondary">
        <p>
          This console helps you run a production shift: check output against plan, spot faults and overdue orders, and act on
          them.
        </p>
        <p>
          The {TOUR_STEPS.length}-step tour points out where everything is on the Dashboard. It takes about a minute and changes
          nothing. You can replay it any time with the <span className="font-medium text-on-surface">Help</span> button in the
          header.
        </p>
      </div>
    </Dialog>
  );
}
