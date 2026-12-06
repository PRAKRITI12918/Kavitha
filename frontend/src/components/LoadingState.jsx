export default function LoadingState({ label = 'Loading…', variant = 'spinner', count = 6 }) {
  if (variant === 'cards') {
    return (
      <div role="status" aria-live="polite" aria-label={label}>
        <span className="sr-only">{label}</span>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: count }).map((_, idx) => (
            <div
              key={idx}
              className="flex h-48 animate-pulse flex-col justify-between rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="h-5 w-16 rounded-full bg-[#EFECE4]" />
                  <div className="h-6 w-6 rounded-md bg-[#EFECE4]" />
                </div>
                <div className="mt-4 h-5 w-4/5 rounded bg-[#EFECE4]" />
                <div className="mt-3 space-y-2">
                  <div className="h-3.5 w-full rounded bg-[#EFECE4]/80" />
                  <div className="h-3.5 w-5/6 rounded bg-[#EFECE4]/80" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[#E6E1D8]/70 pt-3">
                <div className="h-3 w-16 rounded bg-[#EFECE4]" />
                <div className="h-3 w-20 rounded bg-[#EFECE4]" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center rounded-xl border border-[#E6E1D8] bg-[#FCFBF8] px-6 py-14 text-center"
      role="status"
      aria-live="polite"
    >
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#E6E1D8] border-t-[#71816B]" />
      <p className="mt-3 text-sm text-[#5F6258]">{label}</p>
    </div>
  );
}
