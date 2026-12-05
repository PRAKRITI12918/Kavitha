export default function LoadingState({ label = 'Loading…' }) {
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
