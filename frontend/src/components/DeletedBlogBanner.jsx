import { useState } from 'react';
import { AlertTriangle, ArrowLeft, Check, Copy } from 'lucide-react';

export default function DeletedBlogBanner({ onCopyMyText, onBackToLibrary }) {
  const [copyStatus, setCopyStatus] = useState('idle');

  const handleCopy = async () => {
    const ok = await onCopyMyText();
    if (ok) {
      setCopyStatus('copied');
    } else {
      setCopyStatus('failed');
    }
  };

  return (
    <div
      role="alert"
      className="rounded-xl border border-[#D8B4AC] bg-[#FDF7F5] px-5 py-4 text-[#252720]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#9B4D3F]" strokeWidth={1.8} />
          <div>
            <h2 className="font-serif text-base font-semibold text-[#252720]">
              This blog was deleted elsewhere
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-[#5F6258]">
              Changes can no longer be saved. Copy your text before leaving — going back to the
              library discards unsaved text.
            </p>
            <div className="mt-2 min-h-[1.25rem]" aria-live="polite">
              {copyStatus === 'copied' && (
                <p className="text-xs font-medium text-[#55664F]">
                  Copied your title and text to the clipboard.
                </p>
              )}
              {copyStatus === 'failed' && (
                <p className="text-xs font-medium text-[#9B4D3F]">
                  Could not copy automatically. Select your title and body text below and copy
                  manually (Ctrl+C or Cmd+C).
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#71816B] px-3 py-1.5 text-xs font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58]"
          >
            {copyStatus === 'copied' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy my text</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onBackToLibrary}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-[#252720] transition-colors hover:bg-[#EFECE4]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Library</span>
          </button>
        </div>
      </div>
    </div>
  );
}
