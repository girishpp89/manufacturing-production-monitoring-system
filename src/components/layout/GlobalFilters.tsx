"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/inputs";
import { useRetainedValue } from "@/hooks/useRetainedValue";
import { cx } from "@/lib/cx";
import {
  activeFilterCount,
  dateOptions,
  DEFAULT_FILTERS,
  isDefaultFilters,
  plantOptions,
  shiftOptions,
  type GlobalFilters,
} from "@/lib/filters";

/** Maps the select value ("" = All) back to a nullable id. */
const toId = (value: string): string | null => (value === "" ? null : value);

interface FilterSheetProps {
  filters: GlobalFilters | null;
  onApply: (next: GlobalFilters) => void;
  className?: string;
}

/**
 * Global Plant / Shift / Date filters, at every width: a "Filters" header button that opens a
 * right-hand drawer (a bottom sheet below 768px), which keeps the header short. Choices are
 * staged in a draft and only applied with "Apply filters"; closing (×, Escape, backdrop)
 * discards the draft. The button shows how many filters differ from the defaults.
 */
export function FilterDrawer({ filters, onApply, className }: FilterSheetProps) {
  const [draft, setDraft] = useState<GlobalFilters | null>(null);
  const current = filters ?? DEFAULT_FILTERS;
  const count = activeFilterCount(current);
  const open = draft !== null;
  const close = () => setDraft(null);
  // The fields stay visible (read from the last draft) while the drawer slides out.
  const shown = useRetainedValue(draft);

  return (
    <>
      <Button
        icon="tune"
        // Icon-only on phones (the header also holds the account button and bell); the
        // accessible name and the change count stay. Labelled "Filters" from 768px.
        className={cx("max-md:relative max-md:w-11 max-md:px-0", className)}
        disabled={filters === null}
        aria-haspopup="dialog"
        data-tour="filters"
        aria-label={count > 0 ? `Filters, ${count} changed from default` : "Filters"}
        onClick={() => setDraft(current)}
      >
        <span className="max-md:sr-only">Filters</span>
        {count > 0 ? (
          <span
            aria-hidden="true"
            className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1 text-caption text-on-primary tabular max-md:absolute max-md:-top-2 max-md:-right-2 max-md:ml-0"
          >
            {count}
          </span>
        ) : null}
      </Button>

      <Dialog
        open={open}
        onClose={close}
        placement="side"
        title="Filters"
        description="Applies to the dashboard, machines, work orders and alerts."
        footer={
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            <Button icon="restartAlt" onClick={() => setDraft(DEFAULT_FILTERS)} disabled={draft !== null && isDefaultFilters(draft)}>
              Reset
            </Button>
            <Button
              variant="primary"
              icon="check"
              onClick={() => {
                if (draft) onApply(draft);
                close();
              }}
            >
              Apply filters
            </Button>
          </div>
        }
      >
        {shown ? (
          <div className="flex flex-col gap-4">
            <FormField label="Plant">
              {(field) => (
                <Select
                  {...field}
                  value={shown.plantId ?? ""}
                  onValueChange={(next) => setDraft({ ...shown, plantId: toId(next) })}
                  options={plantOptions}
                />
              )}
            </FormField>
            <FormField label="Shift">
              {(field) => (
                <Select
                  {...field}
                  value={shown.shiftId ?? ""}
                  onValueChange={(next) => setDraft({ ...shown, shiftId: toId(next) })}
                  options={shiftOptions(true)}
                />
              )}
            </FormField>
            <FormField label="Production date" hint="Only dates with recorded production in the demo dataset.">
              {(field) => (
                <Select {...field} value={shown.date} onValueChange={(next) => setDraft({ ...shown, date: next })} options={dateOptions} />
              )}
            </FormField>
          </div>
        ) : null}
      </Dialog>
    </>
  );
}

/** Small inline notice when a shared link carried filter values this dataset does not have. */
export function InvalidFilterNotice({ invalid }: { invalid: ReadonlyArray<{ param: string; value: string }> }) {
  if (invalid.length === 0) return null;
  return (
    <p role="status" className="flex items-start gap-2 text-caption text-warning">
      <Icon name="info" size={16} className="mt-px shrink-0" />
      <span>
        Ignored unknown filter value{invalid.length > 1 ? "s" : ""} in the link (
        {invalid.map((entry) => `${entry.param}=${entry.value}`).join(", ")}); showing the default instead.
      </span>
    </p>
  );
}
