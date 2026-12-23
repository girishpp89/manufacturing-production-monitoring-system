import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ErrorState, NoResults } from "@/components/feedback/states";
import { TOAST_TIMEOUT_MS, ToastProvider, useToast } from "@/components/feedback/Toast";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { Textarea } from "@/components/ui/inputs";
import { KpiCard, KpiGrid } from "@/components/ui/KpiCard";
import { Pagination, rangeText } from "@/components/ui/Pagination";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { SortHeader, Table, TBody, THead, TR } from "@/components/ui/Table";

describe("Button", () => {
  it("ignores clicks while loading but stays focusable and announces busy state", async () => {
    const onClick = vi.fn();
    render(
      <Button loading loadingLabel="Saving…" onClick={onClick}>
        Save Changes
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Saving…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).not.toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("IconButton requires and exposes an accessible name", () => {
    render(<IconButton icon="close" label="Close drawer" />);
    expect(screen.getByRole("button", { name: "Close drawer" })).toBeInTheDocument();
  });
});

describe("Badges", () => {
  it("always render a text label (colour is never the only signal)", () => {
    render(
      <>
        <StatusBadge kind="machine" value="Fault" />
        <StatusBadge kind="order" value="Delayed" />
        <StatusBadge kind="overdue" />
        <Badge tone="neutral">3 Active</Badge>
      </>,
    );
    for (const label of ["Fault", "Delayed", "Overdue", "3 Active"]) expect(screen.getByText(label)).toBeInTheDocument();
  });
});

describe("FormField", () => {
  it("links label, hint and error to the control and marks it invalid", () => {
    render(
      <FormField label="Delay Reason" required hint="Visible to the team" error="Enter a delay reason">
        {(field) => <Textarea {...field} />}
      </FormField>,
    );
    const textbox = screen.getByRole("textbox", { name: /Delay Reason/ });
    expect(textbox).toHaveAttribute("aria-invalid", "true");
    expect(textbox).toHaveAttribute("aria-required", "true");
    expect(textbox).toHaveAccessibleDescription(/Enter a delay reason/);
    expect(textbox).toHaveAccessibleDescription(/Visible to the team/);
  });

  it("does not mark a valid control invalid", () => {
    render(<FormField label="Name">{(field) => <Textarea {...field} />}</FormField>);
    expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("aria-invalid");
  });
});

describe("KpiCard", () => {
  it("pairs label and value as a description list term/definition", () => {
    render(
      <KpiGrid label="Operational snapshot">
        <KpiCard label="Production Shortfall" value="180 units" context="22.5% behind 800 planned" tone="critical" />
      </KpiGrid>,
    );
    expect(screen.getByRole("term")).toHaveTextContent("Production Shortfall");
    expect(screen.getByRole("definition")).toHaveTextContent("180 units");
  });
});

describe("ProgressBar", () => {
  it("exposes real values and a spoken value text", () => {
    render(<ProgressBar value={20} max={80} label="WO-102 progress" valueText="20 of 80 units, 25%" />);
    const bar = screen.getByRole("progressbar", { name: "WO-102 progress" });
    expect(bar).toHaveAttribute("aria-valuenow", "20");
    expect(bar).toHaveAttribute("aria-valuemax", "80");
    expect(bar).toHaveAttribute("aria-valuetext", "20 of 80 units, 25%");
  });
});

describe("SortHeader", () => {
  function SortableTable({ onSort }: { onSort: (key: "id" | "due") => void }) {
    return (
      <Table caption="Work orders">
        <THead>
          <TR>
            <SortHeader label="Work Order ID" sortKey="id" activeKey="due" direction="ascending" onSort={onSort} />
            <SortHeader label="Due Date" sortKey="due" activeKey="due" direction="ascending" onSort={onSort} />
          </TR>
        </THead>
        <TBody />
      </Table>
    );
  }

  it("reflects sort state with aria-sort and requests a sort on activation", async () => {
    const onSort = vi.fn();
    render(<SortableTable onSort={onSort} />);
    expect(screen.getByRole("columnheader", { name: /Due Date/ })).toHaveAttribute("aria-sort", "ascending");
    expect(screen.getByRole("columnheader", { name: /Work Order ID/ })).toHaveAttribute("aria-sort", "none");
    await userEvent.click(screen.getByRole("button", { name: /Work Order ID/ }));
    expect(onSort).toHaveBeenCalledWith("id");
  });
});

describe("Pagination", () => {
  it("formats accurate ranges, including the empty case", () => {
    expect(rangeText(1, 6, 8, "work orders")).toBe("Showing 1–6 of 8 work orders");
    expect(rangeText(2, 6, 8, "work orders")).toBe("Showing 7–8 of 8 work orders");
    expect(rangeText(1, 6, 0, "work orders")).toBe("No work orders");
  });

  it("disables Previous/Next at the boundaries and marks the current page", async () => {
    function Harness() {
      const [page, setPage] = useState(1);
      return <Pagination page={page} pageSize={6} totalItems={8} itemLabel="work orders" onPageChange={setPage} />;
    }
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
    await userEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Showing 7–8 of 8 work orders")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();
  });
});

describe("Dialog", () => {
  function DialogHarness({ onCloseSpy }: { onCloseSpy?: () => void }) {
    const [open, setOpen] = useState(false);
    const fieldRef = useRef<HTMLTextAreaElement>(null);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Update Status</Button>
        <Dialog
          open={open}
          onClose={() => {
            onCloseSpy?.();
            setOpen(false);
          }}
          title="Update Work Order Status"
          description="Record status or revise delay reason"
          initialFocusRef={fieldRef}
        >
          <label htmlFor="reason">Delay Reason</label>
          <textarea id="reason" ref={fieldRef} />
        </Dialog>
      </>
    );
  }

  it("opens with an accessible name, focuses the requested field and locks page scroll", async () => {
    render(<DialogHarness />);
    await userEvent.click(screen.getByRole("button", { name: "Update Status" }));
    const dialog = screen.getByRole("dialog", { name: "Update Work Order Status" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("Record status or revise delay reason");
    expect(screen.getByRole("textbox", { name: "Delay Reason" })).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("hidden");
  });

  it("closes on Escape (cancel event) and restores focus to the opener", async () => {
    const onCloseSpy = vi.fn();
    render(<DialogHarness onCloseSpy={onCloseSpy} />);
    const opener = screen.getByRole("button", { name: "Update Status" });
    await userEvent.click(opener);
    const dialog = screen.getByRole("dialog");
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onCloseSpy).toHaveBeenCalledTimes(1);
    expect(dialog).not.toHaveAttribute("open");
    expect(opener).toHaveFocus();
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("closes from the labelled close button", async () => {
    render(<DialogHarness />);
    await userEvent.click(screen.getByRole("button", { name: "Update Status" }));
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });
});

describe("ConfirmationDialog", () => {
  function ConfirmHarness({ onConfirm }: { onConfirm: () => void | Promise<void> }) {
    const [open, setOpen] = useState(true);
    return (
      <ConfirmationDialog
        open={open}
        title="Acknowledge Alert AL-001"
        confirmLabel="Confirm Acknowledgement"
        onCancel={() => setOpen(false)}
        onConfirm={async () => {
          await onConfirm();
          setOpen(false);
        }}
      >
        <p>Acknowledging does not resolve the fault.</p>
      </ConfirmationDialog>
    );
  }

  it("focuses Cancel first and cancelling never confirms", async () => {
    const onConfirm = vi.fn();
    render(<ConfirmHarness onConfirm={onConfirm} />);
    const cancel = screen.getByRole("button", { name: "Cancel" });
    expect(cancel).toHaveFocus();
    await userEvent.click(cancel);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("runs confirm only once even when clicked repeatedly", async () => {
    let resolve: () => void = () => {};
    const onConfirm = vi.fn(() => new Promise<void>((r) => (resolve = r)));
    render(<ConfirmHarness onConfirm={onConfirm} />);
    const confirm = screen.getByRole("button", { name: "Confirm Acknowledgement" });
    await userEvent.click(confirm);
    await userEvent.click(screen.getByRole("button", { name: "Saving…" }));
    await userEvent.click(screen.getByRole("button", { name: "Saving…" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });

  it("keeps the dialog open with a working Retry when confirm fails", async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error("Browser storage is unavailable.")).mockResolvedValueOnce(undefined);
    render(<ConfirmHarness onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole("button", { name: "Confirm Acknowledgement" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Browser storage is unavailable.");
    expect(screen.getByRole("dialog")).toHaveAttribute("open");
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onConfirm).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
  });
});

describe("feedback states", () => {
  it("NoResults offers a working clear action", async () => {
    const onClear = vi.fn();
    render(<NoResults itemLabel="work orders" query="WO-999" onClear={onClear} />);
    expect(screen.getByText(/No work orders match/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it("ErrorState is announced and Retry re-runs the operation", async () => {
    const onRetry = vi.fn();
    render(<ErrorState title="Data could not be loaded" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Data could not be loaded");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("Toast", () => {
  function Trigger() {
    const { showToast } = useToast();
    return <Button onClick={() => showToast({ tone: "success", title: "Delay reason saved", description: "WO-102 history updated." })}>Save</Button>;
  }

  it("announces through a polite status region, can be dismissed and auto-hides", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(
        <ToastProvider>
          <Trigger />
        </ToastProvider>,
      );
      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      expect(screen.getByRole("status")).toHaveTextContent("Delay reason saved. WO-102 history updated.");
      expect(screen.getByRole("list", { name: "Notifications" })).toHaveTextContent("Delay reason saved");

      fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
      expect(screen.getByRole("list", { name: "Notifications" })).not.toHaveTextContent("Delay reason saved");

      fireEvent.click(screen.getByRole("button", { name: "Save" }));
      act(() => vi.advanceTimersByTime(TOAST_TIMEOUT_MS + 10));
      expect(screen.getByRole("list", { name: "Notifications" })).not.toHaveTextContent("Delay reason saved");
    } finally {
      vi.useRealTimers();
    }
  });
});
