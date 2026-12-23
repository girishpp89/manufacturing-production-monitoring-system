"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { IconButton } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cx } from "@/lib/cx";

/*
 * Non-blocking, supplemental feedback. Messages are announced through a persistent
 * polite live region (always mounted, so announcements are reliable). Each toast has a
 * dismiss button and auto-hides after TOAST_TIMEOUT_MS, paused while hovered or focused.
 * Never the only place important information appears.
 */

export type ToastTone = "success" | "error" | "info";
export const TOAST_TIMEOUT_MS = 6000;

interface ToastItem {
  id: number;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastApi {
  showToast: (toast: Omit<ToastItem, "id">) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>");
  return context;
}

const toneStyles: Record<ToastTone, { icon: IconName; classes: string; iconClass: string }> = {
  success: { icon: "checkCircle", classes: "border-running-border", iconClass: "text-running" },
  error: { icon: "error", classes: "border-critical-border", iconClass: "text-critical" },
  info: { icon: "info", classes: "border-border-strong", iconClass: "text-on-surface-secondary" },
};

function ToastCard({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => onDismiss(toast.id), TOAST_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [paused, toast.id, onDismiss]);

  const style = toneStyles[toast.tone];
  return (
    <li
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cx("pointer-events-auto flex items-start gap-3 rounded-card border bg-surface p-3 shadow-overlay", style.classes)}
    >
      <Icon name={style.icon} size={20} className={cx("mt-0.5", style.iconClass)} />
      <div className="min-w-0 flex-1">
        <p className="text-label text-on-surface">{toast.title}</p>
        {toast.description ? <p className="text-body text-on-surface-secondary">{toast.description}</p> : null}
      </div>
      <IconButton icon="close" label="Dismiss notification" variant="ghost" className="-my-1 -mr-1" onClick={() => onDismiss(toast.id)} />
    </li>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [announcement, setAnnouncement] = useState("");
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = nextId.current++;
    setToasts((current) => [...current.slice(-2), { ...toast, id }]);
    setAnnouncement(toast.description ? `${toast.title}. ${toast.description}` : toast.title);
  }, []);

  const api = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      {/* Above the 64px mobile bottom navigation and the safe area; bottom-right from 768px. */}
      <ol
        aria-label="Notifications"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(var(--spacing-bottom-nav)+env(safe-area-inset-bottom)+1rem)] z-50 flex flex-col gap-2 md:inset-x-auto md:right-6 md:bottom-6 md:w-96"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
        ))}
      </ol>
    </ToastContext.Provider>
  );
}
