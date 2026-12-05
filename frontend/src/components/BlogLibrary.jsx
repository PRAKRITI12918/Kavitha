import { useOutletContext } from 'react-router';
import Header from './Header.jsx';

export default function BlogLibrary() {
  const { openMobileNav } = useOutletContext();
  return (
    <div className="flex-1">
      <Header
        title="Writing Library"
        subtitle="Drafts, published essays, and archived notes"
        onMenuClick={openMobileNav}
      />
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <p className="text-sm text-[#5F6258]">Writing Library initializing…</p>
      </main>
    </div>
  );
}
