import { useState } from 'react';
import Head from 'next/head';
import Sidebar from './Sidebar';
import TopBar from './common/TopBar';

export default function Layout({ children, title }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-900">
      <Head>
        <title>{title ? `JITMaster - ${title}` : 'JITMaster'}</title>
      </Head>
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        <TopBar
          onMenuClick={() => setMobileOpen(true)}
          title={title}
        />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
