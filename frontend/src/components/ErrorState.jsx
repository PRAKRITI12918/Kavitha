import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load data right now.',
  onRetry,
  retryLabel = 'Try again',
}) {
  return (
    <div
      className="rounded-xl border border-[#D8B4AC] bg-[#FDF7F5] px-6 py-8 text-center"
      role="alert"
    >
      <AlertCircle className="mx-auto h-6 w-6 text-[#9B4D3F]" strokeWidth={1.75} />
      <h2 className="mt-3 font-serif text-lg font-medium text-[#252720]">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-[#5F6258]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:bg-[#EFECE4]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{retryLabel}</span>
        </button>
      )}
    </div>
  );
}
