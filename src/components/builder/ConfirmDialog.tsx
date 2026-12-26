import { useEffect, useRef } from "react";

/**
 * Asks before an action that throws work away. A native modal dialog: it traps focus, Escape cancels, and the safe
 * choice, Cancel, has focus when it opens.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-message"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => e.target === ref.current && onCancel()}
      className="pop-card m-auto w-[min(26rem,calc(100vw-2rem))] p-5 text-ink backdrop:bg-black/50 backdrop:backdrop-blur-sm"
    >
      <h2 id="confirm-title" className="text-base font-semibold text-ink">
        {title}
      </h2>
      <p id="confirm-message" className="mt-2 text-sm leading-6 text-muted">
        {message}
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <button
          ref={cancelRef}
          type="button"
          onClick={onCancel}
          className="pop-button"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="pop-button pop-button-solid !bg-bad !text-surface"
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
