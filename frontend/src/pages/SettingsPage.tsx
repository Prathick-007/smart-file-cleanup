import React, { useState } from 'react';
import { Settings as SettingsIcon, Shield, Bell, HardDrive, Key, Save, CheckCircle2, Terminal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { user, token } = useAuth();
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [defaultHashAlgo, setDefaultHashAlgo] = useState<string>('SHA-256');
  const [autoQuarantineEmpty, setAutoQuarantineEmpty] = useState<boolean>(false);
  const [notifyOnDuplicates, setNotifyOnDuplicates] = useState<boolean>(true);
  const desktopToken = token || 'Sign in to view your active pairing token';
  const [saved, setSaved] = useState<boolean>(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-slate-800">
        <h2 className="text-xl font-black text-white tracking-tight flex items-center space-x-2.5">
          <SettingsIcon className="w-6 h-6 text-sky-400" />
          <span>System Engine Configuration & Preferences</span>
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Configure quarantine retention windows, cryptographic algorithm policies, and desktop agent integration credentials.
        </p>
      </div>

      {saved && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs rounded-xl flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Settings preferences updated successfully.</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Retention Policy */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-white pb-3 border-b border-slate-800">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Quarantine Retention & Safety Window</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1.5">
              <label className="text-slate-400 font-semibold uppercase text-[11px]">
                Restore Guarantee Deadline (Days)
              </label>
              <input
                type="number"
                min="7"
                max="365"
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
              />
              <p className="text-slate-500 text-[10px]">
                Quarantined files will remain safely restorable for this duration before automatic purging.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-400 font-semibold uppercase text-[11px]">
                Default Cryptographic Engine
              </label>
              <select
                value={defaultHashAlgo}
                onChange={(e) => setDefaultHashAlgo(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-sky-500"
              >
                <option value="SHA-256">SHA-256 (Bit-level collision-proof)</option>
                <option value="MD5">MD5 (Faster streaming for legacy drives)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Automation Toggles */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-white pb-3 border-b border-slate-800">
            <Bell className="w-4 h-4 text-sky-400" />
            <span>Real-Time Notifications & File Monitor Rules</span>
          </div>

          <div className="space-y-3">
            <label className="flex items-center space-x-3 p-3 bg-slate-950/60 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
              <input
                type="checkbox"
                checked={notifyOnDuplicates}
                onChange={(e) => setNotifyOnDuplicates(e.target.checked)}
                className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
              />
              <div>
                <div className="text-xs font-semibold text-white">Instant Duplicate Alerts</div>
                <div className="text-[10px] text-slate-400">
                  Broadcast toast notification when desktop agent detects new duplicate files.
                </div>
              </div>
            </label>

            <label className="flex items-center space-x-3 p-3 bg-slate-950/60 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
              <input
                type="checkbox"
                checked={autoQuarantineEmpty}
                onChange={(e) => setAutoQuarantineEmpty(e.target.checked)}
                className="rounded border-slate-700 text-sky-500 focus:ring-sky-500"
              />
              <div>
                <div className="text-xs font-semibold text-white">Auto-Archive Empty Folders</div>
                <div className="text-[10px] text-slate-400">
                  Automatically clean zero-byte empty directory paths during background scans.
                </div>
              </div>
            </label>
          </div>
        </div>

        {/* Desktop Agent Connection Token */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
          <div className="flex items-center space-x-2 text-sm font-bold text-white pb-3 border-b border-slate-800">
            <Terminal className="w-4 h-4 text-purple-400" />
            <span>Desktop Agent Workstation Pair Key</span>
          </div>

          <div className="space-y-2 text-xs">
            <p className="text-slate-400">
              Use this secret pairing key to connect your local Python desktop agent to this cloud dashboard:
            </p>
            <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 font-mono text-purple-300 flex items-center justify-between">
              <span>{desktopToken}</span>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(desktopToken)}
                className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded text-[10px]"
              >
                Copy Key
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-5 py-2.5 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-sky-500/25 flex items-center space-x-2 transition-all"
          >
            <Save className="w-4 h-4" />
            <span>Save Configuration</span>
          </button>
        </div>
      </form>
    </div>
  );
};
