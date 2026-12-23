"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { Select } from "@/components/ui/inputs";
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

interface FilterBarProps {
  /** Null while the URL has not been read yet (static shell): controls render disabled. */
  filters: GlobalFilters | null;
  onChange: (next: GlobalFilters) => void;
  onReset: () => void;
  className?: string;
}

/** Inline Plant / Shift / Date selects + Reset, used at ≥768px. Changes apply immediately. */
export function GlobalFilterBar({ filters, onChange, onReset, className }: FilterBarProps) {
  const id = useId();
  const current = filters ?? DEFAULT_FILTERS;
  const unavailable = filters === null;
  const atDefaults = isDefaultFilters(current);

  return (
    <div role="group" aria-label="Global filters" className={cx("flex flex-wrap items-center gap-2", className)}>
      <label htmlFor={`${id}-plant`} className="sr-only">
        Plant
      </label>
      <Select
        id={`${id}-plant`}
        className="w-32"
        value={current.plantId ?? ""}
        disabled={unavailable}
        onChange={(event) => onChange({ ...current, plantId: toId(event.target.value) })}
      >
        {plantOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <label htmlFor={`${id}-shift`} className="sr-only">
        Shift
      </label>
      <Select
        id={`${id}-shift`}
        className="w-32"
        value={current.shiftId ?? ""}
        disabled={unavailable}
        onChange={(event) => onChange({ ...current, shiftId: toId(event.target.value) })}
      >
        {shiftOptions().map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <label htmlFor={`${id}-date`} className="sr-only">
        Production date
      </label>
      <Select
        id={`${id}-date`}
        className="w-48"
        value={current.date}
        disabled={unavailable}
        onChange={(event) => onChange({ ...current, date: event.target.value })}
      >
        {dateOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>

      <Button
        icon="restartAlt"
        onClick={onReset}
        disabled={unavailable || atDefaults}
        title={atDefaults ? "Filters are already at the defaults" : undefined}
      >
        Reset<span className="hidden xl:inline"> Filters</span>
      </Button>
    </div>
  );
}

interface FilterSheetProps {
  filters: GlobalFilters | null;
  onApply: (next: GlobalFilters) => void;
  className?: string;
}

/**
 * Mobile (<768px): a "Filters" button that opens a bottom sheet. Choices are staged in a
 * draft and only applied with "Apply filters"; closing (×, Escape) discards the draft.
 */
export function MobileFilterSheet({ filters, onApply, className }: FilterSheetProps) {
  const [draft, setDraft] = useState<GlobalFilters | null>(null);
  const current = filters ?? DEFAULT_FILTERS;
  const count = activeFilterCount(current);
  const open = draft !== null;
  const close = () => setDraft(null);

  return (
    <>
      <Button
        icon="tune"
        // Icon-only on phones (the header also holds the account button and bell); the
        // accessible name and the change count stay.
        className={cx("max-md:relative max-md:w-11 max-md:px-0", className)}
        disabled={filters === null}
        aria-haspopup="dialog"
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
        {draft ? (
          <div className="flex flex-col gap-4">
            <FormField label="Plant">
              {(field) => (
                <Select {...field} value={draft.plantId ?? ""} onChange={(e) => setDraft({ ...draft, plantId: toId(e.target.value) })}>
                  {plantOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField label="Shift">
              {(field) => (
                <Select {...field} value={draft.shiftId ?? ""} onChange={(e) => setDraft({ ...draft, shiftId: toId(e.target.value) })}>
                  {shiftOptions(true).map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              )}
            </FormField>
            <FormField label="Production date" hint="Only dates with recorded production in the demo dataset.">
              {(field) => (
                <Select {...field} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })}>
                  {dateOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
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
