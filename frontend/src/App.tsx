import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { ScanSetupPage } from './pages/ScanSetupPage';
import { DashboardPage } from './pages/DashboardPage';
import { DuplicateFilesPage } from './pages/DuplicateFilesPage';
import { SimilarFilesPage } from './pages/SimilarFilesPage';
import { FileCategoriesPage } from './pages/FileCategoriesPage';
import { LargestFilesPage } from './pages/LargestFilesPage';
import { LargestFoldersPage } from './pages/LargestFoldersPage';
import { StorageReportsPage } from './pages/StorageReportsPage';
import { QuarantineCenterPage } from './pages/QuarantineCenterPage';
import { RecoveryCenterPage } from './pages/RecoveryCenterPage';
import { UserManagementPage } from './pages/UserManagementPage';
import { SettingsPage } from './pages/SettingsPage';
import { SidebarPage } from './types';

const AuthenticatedApp: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState<SidebarPage>('dashboard');

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-mono text-xs">
        Loading Smart File Cleanup Pro Environment...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderActivePage = () => {
    switch (currentPage) {
      case 'scan-setup':
        return <ScanSetupPage onNavigateToDashboard={() => setCurrentPage('dashboard')} />;
      case 'dashboard':
        return <DashboardPage onNavigatePage={(page) => setCurrentPage(page)} />;
      case 'duplicates':
        return <DuplicateFilesPage />;
      case 'similar':
        return <SimilarFilesPage />;
      case 'categories':
        return <FileCategoriesPage />;
      case 'largest-files':
        return <LargestFilesPage />;
      case 'largest-folders':
        return <LargestFoldersPage />;
      case 'reports':
        return <StorageReportsPage />;
      case 'quarantine':
        return <QuarantineCenterPage />;
      case 'recovery':
        return <RecoveryCenterPage />;
      case 'users':
        return <UserManagementPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigatePage={(page) => setCurrentPage(page)} />;
    }
  };

  return (
    <MainLayout currentPage={currentPage} onSelectPage={setCurrentPage}>
      {renderActivePage()}
    </MainLayout>
  );
};

export function App() {
  return (
    <AuthProvider>
      <WebSocketProvider>
        <AuthenticatedApp />
      </WebSocketProvider>
    </AuthProvider>
  );
}

export default App;
