import { Menu } from 'lucide-react';

export default function Header({ title, subtitle, actions, onMenuClick }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E6E1D8] bg-[#F7F5F0]/90 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] p-2 text-[#252720] hover:bg-[#EFECE4] lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-serif text-xl font-semibold tracking-tight text-[#252720] sm:text-2xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-[#5F6258] sm:text-sm">{subtitle}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex shrink-0 items-center gap-2.5">{actions}</div>}
      </div>
    </header>
  );
}
