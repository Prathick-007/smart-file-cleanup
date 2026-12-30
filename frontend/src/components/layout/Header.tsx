import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useWebSocket } from '../../context/WebSocketContext';
import {
  Bell,
  RefreshCw,
  User,
  LogOut,
  Shield,
  Activity,
  Layers,
  ChevronDown
} from 'lucide-react';
import { Role } from '../../types';

interface HeaderProps {
  onRefresh: () => void;
  isRefreshing: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onRefresh, isRefreshing }) => {
  const { user, logout, switchDemoAccount, demoEnabled } = useAuth();
  const { isConnected, scanProgress, notifications } = useWebSocket();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);

  const isScanning = scanProgress?.status === 'scanning';

  return (
    <header className="h-16 bg-slate-900/90 border-b border-slate-800 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-40">
      {/* Product Logo & Brand */}
      <div className="flex items-center space-x-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-sky-500/20">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-base font-extrabold text-white tracking-tight">Smart File Cleanup</h1>
            <span className="bg-gradient-to-r from-sky-400 to-indigo-400 text-slate-950 font-black text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wider">
              PRO
            </span>
          </div>
          <div className="text-[11px] text-slate-400 font-medium">Enterprise Duplicate & Storage Intelligence</div>
        </div>
      </div>

      {/* Center Scan & WebSocket Status */}
      <div className="hidden md:flex items-center space-x-4">
        {/* Real-time Socket Indicator */}
        <div className="flex items-center space-x-1.5 bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-full text-xs font-mono">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'}`} />
          <span className="text-slate-400">{isConnected ? 'Cloud Sync: Live' : 'Reconnecting...'}</span>
        </div>

        {/* Scan Status Pill */}
        <div className="flex items-center space-x-2 bg-slate-950/60 border border-slate-800 px-3 py-1.5 rounded-full text-xs">
          <Activity className={`w-3.5 h-3.5 ${isScanning ? 'text-amber-400 animate-spin' : 'text-slate-400'}`} />
          <span className="font-medium text-slate-300">
            {isScanning
              ? `Scanning: ${scanProgress.progress_percentage || 0}% (${scanProgress.files_processed || 0} files)`
              : 'Scan Status: Ready'}
          </span>
        </div>
      </div>

      {/* Right User & Actions */}
      <div className="flex items-center space-x-3">
        {/* Manual Refresh */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Refresh Data"
          className="p-2 text-slate-400 hover:text-white bg-slate-950/50 hover:bg-slate-800 border border-slate-800 rounded-lg transition-all"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-sky-400' : ''}`} />
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="p-2 text-slate-400 hover:text-white bg-slate-950/50 hover:bg-slate-800 border border-slate-800 rounded-lg transition-all relative"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-sky-500 text-[10px] font-bold text-white flex items-center justify-center animate-bounce">
                {notifications.length}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs font-bold text-white">
                <span>Recent System Events</span>
                <span className="text-[10px] text-slate-500 font-mono">{notifications.length} unread</span>
              </div>
              <div className="max-h-64 overflow-y-auto mt-2 space-y-2">
                {notifications.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-500">No active alerts. All systems normal.</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-2 rounded bg-slate-950/70 border border-slate-800/80 text-xs">
                      <div className="font-semibold text-white">{n.title}</div>
                      <div className="text-slate-400 text-[11px] mt-0.5">{n.message}</div>
                      <div className="text-[10px] text-slate-500 mt-1 font-mono">{n.timestamp}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile & Demo Switcher */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-2.5 p-1.5 pl-2.5 bg-slate-950/60 hover:bg-slate-800 border border-slate-800 rounded-lg transition-all"
          >
            <div className="w-6 h-6 rounded-md bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center font-bold text-xs uppercase">
              {user?.name?.charAt(0) || 'U'}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-white leading-tight">{user?.name || 'Authorized User'}</div>
              <div className="text-[10px] text-slate-400 capitalize">{user?.role || 'user'}</div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl p-2 z-50 text-xs animate-in fade-in zoom-in-95">
              <div className="p-2.5 bg-slate-950 rounded-lg mb-2">
                <div className="font-bold text-white">{user?.name}</div>
                <div className="text-slate-400 text-[11px] truncate">{user?.email}</div>
                <div className="mt-1.5 inline-block px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20 font-mono text-[10px] uppercase font-bold">
                  {user?.role}
                </div>
              </div>

              {/* Quick Demo Switcher (only shown when VITE_DEMO_* env vars are configured) */}
              {demoEnabled && (
                <>
                  <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Switch Demo Persona:
                  </div>
                  <div className="space-y-1 mb-2">
                    <button
                      onClick={() => { switchDemoAccount('administrator'); setShowUserMenu(false); }}
                      className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between hover:bg-slate-800 ${
                        user?.role === 'administrator' ? 'text-sky-400 font-bold bg-slate-800/60' : 'text-slate-300'
                      }`}
                    >
                      <span>Enterprise Administrator</span>
                      <Shield className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => { switchDemoAccount('manager'); setShowUserMenu(false); }}
                      className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between hover:bg-slate-800 ${
                        user?.role === 'manager' ? 'text-sky-400 font-bold bg-slate-800/60' : 'text-slate-300'
                      }`}
                    >
                      <span>Storage Operations Manager</span>
                      <User className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => { switchDemoAccount('user'); setShowUserMenu(false); }}
                      className={`w-full text-left px-2 py-1.5 rounded flex items-center justify-between hover:bg-slate-800 ${
                        user?.role === 'user' ? 'text-sky-400 font-bold bg-slate-800/60' : 'text-slate-300'
                      }`}
                    >
                      <span>Regular User (Alex)</span>
                      <User className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </>
              )}

              <div className="pt-2 border-t border-slate-800">
                <button
                  onClick={() => { logout(); setShowUserMenu(false); }}
                  className="w-full text-left px-2 py-1.5 rounded text-rose-400 hover:bg-rose-500/10 flex items-center space-x-2"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
