"use client";

import { useRef, type ReactNode } from "react";
import { Button } from "@/components/ui";

/**
 * Confirmation for destructive actions, built on the native <dialog> element,
 * which already traps focus, closes on Escape and restores focus to the trigger.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: {
  trigger: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  return (
    <>
      <Button variant="danger" onClick={() => ref.current?.showModal()}>
        {trigger}
      </Button>
      <dialog
        ref={ref}
        aria-labelledby="confirm-title"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl border border-stone-200 bg-white p-6 text-charcoal backdrop:bg-charcoal/40"
      >
        <h2 id="confirm-title" className="text-base font-semibold text-balance">
          {title}
        </h2>
        <div className="mt-2 text-sm text-pretty text-stone-700">{description}</div>
        <form method="dialog" className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" type="submit" autoFocus>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirm();
              ref.current?.close();
            }}
          >
            {confirmLabel}
          </Button>
        </form>
      </dialog>
    </>
  );
}
