"use client";

import { IconButton } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useAppData } from "@/context/AppDataProvider";

/** Explains when demo changes can't be saved or restored (storage blocked, unreadable data). */
export function StorageNotice() {
  const { notice, dismissNotice } = useAppData();
  if (!notice) return null;
  return (
    <div role="status" className="border-b border-warning-border bg-warning-bg">
      <div className="mx-auto flex w-full max-w-[100rem] items-center gap-3 px-4 py-2 md:px-6 xl:px-8">
        <Icon name="warning" size={20} className="shrink-0 text-warning" />
        <p className="min-w-0 flex-1 text-body text-on-surface">{notice}</p>
        <IconButton icon="close" label="Dismiss storage message" variant="ghost" onClick={dismissNotice} />
      </div>
    </div>
  );
}
