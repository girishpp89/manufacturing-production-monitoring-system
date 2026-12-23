"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type Ref } from "react";
import { cx } from "@/lib/cx";
import { Icon } from "./Icon";

/*
 * Themed select (replaces the browser's native dropdown, owner request), built on the
 * WAI-ARIA "select-only combobox" pattern:
 *   - a <button role="combobox"> keeps focus and shows the chosen label;
 *   - its listbox opens in the browser top layer (Popover API), so it is never clipped by a
 *     scrolling drawer or dialog, and sits above modal dialogs. It flips above the control
 *     when there is no room below;
 *   - keyboard: ↓/↑/Enter/Space/Alt+↓ open; ↓/↑/Home/End/PageUp/PageDown move; Enter/Space
 *     choose; Escape closes (without closing a surrounding dialog); Tab closes; typing jumps
 *     to the next option starting with those letters;
 *   - the active option is announced through aria-activedescendant; disabled options are
 *     skipped and marked aria-disabled.
 * Use with FormField (spread its field props) or give it an aria-label.
 */

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  options: readonly SelectOption[];
  /** Controlled value. Omit and pass defaultValue for an uncontrolled select. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
  "aria-required"?: boolean;
  disabled?: boolean;
  /** Classes for the outer wrapper (width, grid placement). */
  className?: string;
  ref?: Ref<HTMLButtonElement>;
}

const LIST_MAX_HEIGHT = 288;
/** Top-layer popovers where supported; otherwise the fixed-position list still works. */
const supportsPopover = () => typeof HTMLElement !== "undefined" && "showPopover" in HTMLElement.prototype;
const GAP = 4;

function nextEnabled(options: readonly SelectOption[], from: number, step: 1 | -1): number {
  for (let i = from + step; i >= 0 && i < options.length; i += step) if (!options[i]!.disabled) return i;
  return from;
}

function firstEnabled(options: readonly SelectOption[], fromEnd = false): number {
  const order = options.map((_, i) => i);
  if (fromEnd) order.reverse();
  return order.find((i) => !options[i]!.disabled) ?? -1;
}

/** The trigger's visible label text, used to name the listbox. */
function triggerLabel(trigger: HTMLButtonElement): string {
  const own = trigger.getAttribute("aria-label");
  if (own) return own;
  const labelledBy = trigger.getAttribute("aria-labelledby");
  if (labelledBy) return labelledBy.split(" ").map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
  return trigger.labels?.[0]?.textContent?.replace("*", "").trim() ?? "";
}

export function Select({
  options,
  value,
  defaultValue,
  onValueChange,
  id,
  disabled,
  className,
  ref,
  ...aria
}: SelectProps) {
  const [uncontrolled, setUncontrolled] = useState(defaultValue ?? options[0]?.value ?? "");
  const selectedValue = value ?? uncontrolled;
  const selectedIndex = options.findIndex((o) => o.value === selectedValue);
  const selected = options[selectedIndex];

  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [listName, setListName] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typeahead = useRef({ text: "", timer: 0 });
  const baseId = useId();
  const listId = `${baseId}-listbox`;
  const optionId = (index: number) => `${baseId}-option-${index}`;

  const setTriggerRef = (node: HTMLButtonElement | null) => {
    triggerRef.current = node;
    if (typeof ref === "function") ref(node);
    else if (ref) ref.current = node;
  };

  const choose = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (value === undefined) setUncontrolled(option.value);
    if (option.value !== selectedValue) onValueChange?.(option.value);
    setOpen(false);
  };

  const openList = (start?: number) => {
    if (disabled) return;
    if (triggerRef.current) setListName(triggerLabel(triggerRef.current));
    setActive(start ?? (selectedIndex >= 0 && !selected?.disabled ? selectedIndex : firstEnabled(options)));
    setOpen(true);
  };

  // Show the listbox in the top layer and keep it attached to the trigger.
  useLayoutEffect(() => {
    const list = listRef.current;
    const trigger = triggerRef.current;
    if (!open || !list || !trigger) return;
    if (typeof list.showPopover === "function" && !list.matches(":popover-open")) list.showPopover();

    const place = () => {
      const box = trigger.getBoundingClientRect();
      const below = window.innerHeight - box.bottom - GAP - 8;
      const above = box.top - GAP - 8;
      const wanted = Math.min(list.scrollHeight, LIST_MAX_HEIGHT);
      const flip = below < Math.min(wanted, 160) && above > below;
      list.style.minWidth = `${box.width}px`;
      list.style.maxWidth = `${window.innerWidth - 16}px`;
      list.style.maxHeight = `${Math.max(120, Math.min(LIST_MAX_HEIGHT, flip ? above : below))}px`;
      list.style.left = `${Math.max(8, Math.min(box.left, window.innerWidth - list.offsetWidth - 8))}px`;
      list.style.top = flip ? "auto" : `${box.bottom + GAP}px`;
      list.style.bottom = flip ? `${window.innerHeight - box.top + GAP}px` : "auto";
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      if (typeof list.hidePopover === "function" && list.matches(":popover-open")) list.hidePopover();
    };
  }, [open]);

  // Close on a press outside the control and its list.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!triggerRef.current?.contains(target) && !listRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => document.removeEventListener("pointerdown", onPointerDown, true);
  }, [open]);

  // Keep the active option in view.
  useEffect(() => {
    if (open && active >= 0) document.getElementById(optionId(active))?.scrollIntoView?.({ block: "nearest" });
    // optionId is derived from a stable useId value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const findByText = (key: string): number => {
    const state = typeahead.current;
    window.clearTimeout(state.timer);
    state.text += key.toLowerCase();
    state.timer = window.setTimeout(() => (state.text = ""), 600);
    const start = open ? active : selectedIndex;
    const ordered = options.map((_, i) => (start + 1 + i) % options.length);
    // A repeated single letter cycles through matches; otherwise match the typed prefix.
    const repeated = state.text.length > 1 && [...state.text].every((c) => c === state.text[0]);
    const needle = repeated ? state.text[0]! : state.text;
    return ordered.find((i) => !options[i]!.disabled && options[i]!.label.toLowerCase().startsWith(needle)) ?? -1;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const { key } = event;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        openList();
      } else if (key === "Home" || key === "End") {
        event.preventDefault();
        openList(firstEnabled(options, key === "End"));
      } else if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const match = findByText(key);
        if (match >= 0) openList(match);
      }
      return;
    }
    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        if (event.altKey) return;
        setActive((i) => nextEnabled(options, i, 1));
        return;
      case "ArrowUp":
        event.preventDefault();
        if (event.altKey) {
          choose(active);
          return;
        }
        setActive((i) => nextEnabled(options, i, -1));
        return;
      case "Home":
      case "End":
        event.preventDefault();
        setActive(firstEnabled(options, key === "End"));
        return;
      case "PageDown":
      case "PageUp": {
        event.preventDefault();
        let index = active;
        for (let n = 0; n < 10; n += 1) index = nextEnabled(options, index, key === "PageDown" ? 1 : -1);
        setActive(index);
        return;
      }
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        return;
      case "Escape":
        // Close the list only: a surrounding dialog stays open.
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        return;
      case "Tab":
        setOpen(false);
        return;
      default:
        if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const match = findByText(key);
          if (match >= 0) setActive(match);
        }
    }
  };

  return (
    <div className={cx("relative min-w-0", className)}>
      <button
        ref={setTriggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        data-value={selectedValue}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        onBlur={(event) => {
          if (!listRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
        }}
        className={cx(
          "flex min-h-11 w-full min-w-0 cursor-pointer items-center gap-2 rounded-btn border border-border-input bg-surface pr-3 pl-3 text-left text-body text-on-surface transition-colors",
          "hover:border-on-surface-secondary aria-expanded:border-primary aria-invalid:border-2 aria-invalid:border-critical",
          "disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:text-on-surface-muted",
        )}
        {...aria}
      >
        <span className="min-w-0 flex-1 truncate">{selected?.label ?? ""}</span>
        <Icon
          name="keyboardArrowDown"
          size={20}
          className={cx("shrink-0 text-on-surface-secondary transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open ? (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={listName || undefined}
          popover={supportsPopover() ? "manual" : undefined}
          // Keep focus on the trigger while the pointer is used inside the list.
          onPointerDown={(event) => event.preventDefault()}
          onMouseDown={(event) => event.preventDefault()}
          className="select-popover fixed inset-auto m-0 overflow-y-auto overscroll-contain rounded-card border border-border bg-surface p-1 text-on-surface shadow-overlay"
        >
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <div
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={isSelected}
                aria-disabled={option.disabled || undefined}
                data-value={option.value}
                onPointerMove={() => !option.disabled && active !== index && setActive(index)}
                onClick={() => choose(index)}
                className={cx(
                  "flex min-h-10 cursor-pointer items-center gap-2 rounded-btn px-3 py-2 text-body select-none",
                  index === active && !option.disabled && "bg-surface-subtle",
                  isSelected ? "font-medium text-primary" : "text-on-surface",
                  option.disabled && "cursor-not-allowed text-on-surface-muted",
                )}
              >
                <span className="min-w-0 flex-1">{option.label}</span>
                {isSelected ? <Icon name="check" size={18} className="shrink-0" /> : <span className="w-[18px] shrink-0" />}
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
