import { NavLink, Link, useNavigate } from 'react-router';
import { Feather, LayoutDashboard, BookOpen, Lightbulb, PenLine, Settings, Sparkles, X } from 'lucide-react';

const navItems = [
  { to: '/', label: 'Home', icon: LayoutDashboard, end: true },
  { to: '/blogs', label: 'Writing Library', icon: BookOpen },
  { to: '/thoughts', label: 'Thoughts', icon: Lightbulb },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();

  const handleCaptureThought = () => {
    onClose?.();
    navigate('/thoughts', {
      state: { focusCaptureToken: `${Date.now()}-${Math.random()}` },
    });
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#252720]/25 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-[#E6E1D8] bg-[#F7F5F0] transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        <div className="flex items-center justify-between border-b border-[#E6E1D8] px-6 py-5">
          <Link to="/" onClick={onClose} className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] text-[#71816B] transition-colors group-hover:border-[#71816B]">
              <Feather className="h-4.5 w-4.5" strokeWidth={1.75} />
            </span>
            <div>
              <span className="block font-serif text-lg font-semibold tracking-tight text-[#252720]">
                Quillora
              </span>
              <span className="block text-[11px] tracking-wide text-[#5F6258]">
                Personal Writing Studio
              </span>
            </div>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-[#5F6258] hover:bg-[#EFECE4] hover:text-[#252720] lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2.5 px-4 pt-5">
          <Link
            to="/blogs/new"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#71816B] px-4 py-2.5 text-sm font-medium text-[#FCFBF8] transition-colors hover:bg-[#5E6D58]"
          >
            <PenLine className="h-4 w-4" />
            <span>New Blog</span>
          </Link>

          <button
            type="button"
            onClick={handleCaptureThought}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E6E1D8] bg-[#FCFBF8] px-4 py-2 text-sm font-medium text-[#252720] transition-colors hover:border-[#71816B] hover:bg-[#EFECE4]/60"
          >
            <Sparkles className="h-4 w-4 text-[#71816B]" />
            <span>Capture thought</span>
          </button>
        </div>

        <nav className="mt-6 flex-1 space-y-1 px-3">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#EFECE4] text-[#252720]'
                    : 'text-[#5F6258] hover:bg-[#EFECE4]/60 hover:text-[#252720]'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0 text-[#71816B]" strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-[#E6E1D8] px-6 py-4">
          <p className="font-serif text-xs italic leading-relaxed text-[#5F6258]">
            Think deeply. Research wisely. Write naturally.
          </p>
        </div>
      </aside>
    </>
  );
}
