import { useEffect, useRef } from 'react';

export default function ConfirmationDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  busy = false,
  confirmDisabled = false,
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  const previousFocusRef = useRef(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      if (!wasOpenRef.current) {
        previousFocusRef.current = document.activeElement;
        wasOpenRef.current = true;
      }
      cancelRef.current?.focus();

      const onKeyDown = (e) => {
        if (e.key === 'Escape' && !busy) {
          onCancel();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected && typeof prev.focus === 'function') {
        prev.focus();
      }
    }
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#252720]/35 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-6 shadow-sm">
        <h2 id="confirm-dialog-title" className="font-serif text-lg font-semibold text-[#252720]">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#5F6258]">{message}</p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-[#E6E1D8] bg-[#F7F5F0] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:bg-[#EFECE4] disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy || confirmDisabled}
            onClick={onConfirm}
            className={`rounded-lg px-4 py-2 text-sm font-medium text-[#FCFBF8] transition-colors disabled:opacity-50 ${
              destructive
                ? 'bg-[#9B4D3F] hover:bg-[#823E32]'
                : 'bg-[#71816B] hover:bg-[#5E6D58]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
