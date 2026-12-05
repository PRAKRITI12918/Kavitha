import { useOutletContext, useParams } from 'react-router';
import Header from './Header.jsx';

export default function BlogEditorPage() {
  const { id } = useParams();
  const { openMobileNav } = useOutletContext();
  return (
    <div className="flex-1">
      <Header
        title={id === 'new' ? 'New Blog' : 'Edit Blog'}
        subtitle="Editorial workspace"
        onMenuClick={openMobileNav}
      />
      <main className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
        <p className="text-sm text-[#5F6258]">Editor initializing…</p>
      </main>
    </div>
  );
}
