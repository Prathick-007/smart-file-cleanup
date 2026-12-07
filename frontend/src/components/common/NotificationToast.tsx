import React from 'react';
import { useWebSocket } from '../../context/WebSocketContext';
import { X, CheckCircle, AlertTriangle, AlertCircle, Info } from 'lucide-react';

export const NotificationToast: React.FC = () => {
  const { notifications, removeNotification } = useWebSocket();

  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col space-y-2 max-w-sm w-full pointer-events-none">
      {notifications.map((n) => {
        const icons = {
          success: <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />,
          warning: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
          error: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />,
          info: <Info className="w-5 h-5 text-sky-400 shrink-0" />,
        };

        const borders = {
          success: 'border-emerald-500/30 bg-slate-900/95',
          warning: 'border-amber-500/30 bg-slate-900/95',
          error: 'border-rose-500/30 bg-slate-900/95',
          info: 'border-sky-500/30 bg-slate-900/95',
        };

        return (
          <div
            key={n.id}
            className={`pointer-events-auto p-4 rounded-xl border ${borders[n.level]} shadow-2xl backdrop-blur-md flex items-start justify-between space-x-3 transition-all animate-in slide-in-from-right`}
          >
            <div className="flex items-start space-x-3">
              {icons[n.level]}
              <div>
                <div className="text-xs font-bold text-white tracking-wide">{n.title}</div>
                <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">{n.message}</div>
                <div className="text-[10px] text-slate-500 mt-1 font-mono">{n.timestamp}</div>
              </div>
            </div>
            <button
              onClick={() => removeNotification(n.id)}
              className="text-slate-500 hover:text-white p-1 rounded transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
