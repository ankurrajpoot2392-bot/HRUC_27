import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const AppLayout: React.FC = () => {
  const isDashboard = useLocation().pathname === '/applications';
  if (isDashboard) {
    return (
      <div className="grid min-h-svh grid-cols-[72px_minmax(0,1fr)] gap-0 bg-white lg:grid-cols-[184px_minmax(0,1fr)] 2xl:grid-cols-[214px_minmax(0,1fr)]">
        <Sidebar />
        <main className="min-w-0">
          <Topbar />
          <div className="p-4 xl:p-5 2xl:p-[30px]"><Outlet /></div>
        </main>
      </div>
    );
  }
  return (
    <div className="shell">
      <Sidebar />
      <main className="main">
        <Topbar />
        <div className="content">
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default AppLayout;
