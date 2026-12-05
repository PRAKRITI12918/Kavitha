import { useOutletContext } from 'react-router';
import Header from './Header.jsx';

export default function Dashboard() {
  const { openMobileNav } = useOutletContext();
  return (
    <div className="flex-1">
      <Header
        title="Studio"
        subtitle="Think deeply. Research wisely. Write naturally."
        onMenuClick={openMobileNav}
      />
      <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8">
        <p className="text-sm text-[#5F6258]">Studio workspace initializing…</p>
      </main>
    </div>
  );
}
