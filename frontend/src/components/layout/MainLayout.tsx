import React, { useState } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { NotificationToast } from '../common/NotificationToast';
import { SidebarPage } from '../../types';

interface MainLayoutProps {
  currentPage: SidebarPage;
  onSelectPage: (page: SidebarPage) => void;
  children: React.ReactNode;
  onRefreshData?: () => void;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  currentPage,
  onSelectPage,
  children,
  onRefreshData,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    if (onRefreshData) {
      await onRefreshData();
    }
    setTimeout(() => setIsRefreshing(false), 600);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100">
      <Header onRefresh={handleRefresh} isRefreshing={isRefreshing} />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar currentPage={currentPage} onSelectPage={onSelectPage} />
        <main className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-slate-950 via-slate-900/30 to-slate-950">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
      <NotificationToast />
    </div>
  );
};
