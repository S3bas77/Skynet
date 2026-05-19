import type { FC, ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

interface DashboardLayoutProps {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}

export const DashboardLayout: FC<DashboardLayoutProps> = ({ title, subtitle, actions, children }) => {
  return (
    <div className="min-h-screen w-full bg-slate-100 text-slate-900">
      <div className="flex min-h-screen w-full flex-col md:flex-row">
        <Sidebar />

        <div className="flex min-h-screen w-full flex-1 flex-col overflow-hidden">
          <Topbar title={title} subtitle={subtitle} actions={actions} />

          <main className="flex-1 overflow-auto px-4 py-6 md:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
