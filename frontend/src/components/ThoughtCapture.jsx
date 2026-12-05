import { useOutletContext } from 'react-router';
import Header from './Header.jsx';

export default function ThoughtCapture() {
  const { openMobileNav } = useOutletContext();
  return (
    <div className="flex-1">
      <Header
        title="Thoughts"
        subtitle="Quick sparks, observations, and fragments"
        onMenuClick={openMobileNav}
      />
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <p className="text-sm text-[#5F6258]">Thoughts workspace initializing…</p>
      </main>
    </div>
  );
}
