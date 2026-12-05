export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="rounded-xl border border-dashed border-[#E6E1D8] bg-[#FCFBF8]/60 px-6 py-14 text-center">
      {Icon && (
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E1D8] bg-[#F7F5F0] text-[#71816B]">
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </div>
      )}
      <h2 className="mt-4 font-serif text-lg font-medium text-[#252720]">{title}</h2>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[#5F6258]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
