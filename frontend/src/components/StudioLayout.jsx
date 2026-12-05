import { useState } from 'react';
import { Outlet } from 'react-router';
import Sidebar from './Sidebar.jsx';

export default function StudioLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#F7F5F0] text-[#252720]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Outlet context={{ openMobileNav: () => setSidebarOpen(true) }} />
      </div>
    </div>
  );
}
