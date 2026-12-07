import React, { createContext, useContext, useEffect, useState, useRef } from 'react';

export interface ToastNotification {
  id: string;
  title: string;
  message: string;
  level: 'info' | 'success' | 'warning' | 'error';
  timestamp: string;
}

export interface LiveFileEvent {
  event_type: string;
  path: string;
  file_name: string;
  size_formatted?: string;
  timestamp: string;
}

interface WebSocketContextType {
  isConnected: boolean;
  scanProgress: any | null;
  latestFileEvent: LiveFileEvent | null;
  notifications: ToastNotification[];
  removeNotification: (id: string) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [scanProgress, setScanProgress] = useState<any | null>(null);
  const [latestFileEvent, setLatestFileEvent] = useState<LiveFileEvent | null>(null);
  const [notifications, setNotifications] = useState<ToastNotification[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const addNotification = (title: string, message: string, level: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    const newNotif: ToastNotification = {
      id: Math.random().toString(36).substring(2, 9),
      title,
      message,
      level,
      timestamp: new Date().toLocaleTimeString()
    };
    setNotifications(prev => [newNotif, ...prev.slice(0, 9)]);

    // Auto-dismiss after 6 seconds
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== newNotif.id));
    }, 6000);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  useEffect(() => {
    let ws: WebSocket;
    let reconnectTimeout: any;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws/live`;

      try {
        ws = new WebSocket(wsUrl);
        wsRef.current = ws;

        ws.onopen = () => {
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'SCAN_PROGRESS') {
              setScanProgress(data.data);
            } else if (data.type === 'FILE_EVENT') {
              setLatestFileEvent(data.data);
              addNotification(
                `File Event: ${data.event.toUpperCase()}`,
                `${data.data.file_name} was detected on local workstation.`,
                'info'
              );
            } else if (data.type === 'NOTIFICATION') {
              addNotification(data.data.title, data.data.message, data.data.level);
            }
          } catch {
            // Heartbeat or raw text pong
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          reconnectTimeout = setTimeout(connect, 3000);
        };

        ws.onerror = () => {
          setIsConnected(false);
        };
      } catch {
        setIsConnected(false);
        reconnectTimeout = setTimeout(connect, 4000);
      }
    };

    connect();

    // Heartbeat ping every 15s
    const pingInterval = setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send('ping');
      }
    }, 15000);

    return () => {
      clearInterval(pingInterval);
      clearTimeout(reconnectTimeout);
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return (
    <WebSocketContext.Provider
      value={{
        isConnected,
        scanProgress,
        latestFileEvent,
        notifications,
        removeNotification
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => {
  const ctx = useContext(WebSocketContext);
  if (!ctx) throw new Error('useWebSocket must be used inside WebSocketProvider');
  return ctx;
};
