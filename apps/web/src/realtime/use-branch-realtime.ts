import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { apiOrigin, apiPost, getAccessToken, setAccessToken } from '@/services/api';

export type RealtimeChannel = 'orders' | 'kitchen' | 'tables';
export type BranchEvent = { event: string; tenantId: string; branchId: string; [key: string]: unknown };

export function useBranchRealtime(channel: RealtimeChannel, branchId: string, onEvent: (event: BranchEvent) => void) {
  const handler = useRef(onEvent);
  const [connected, setConnected] = useState(false);
  useEffect(() => { handler.current = onEvent; }, [onEvent]);
  useEffect(() => {
    if (!branchId || !getAccessToken()) { setConnected(false); return; }
    const socket = io(apiOrigin, { path: '/socket.io', auth: (callback) => callback({ token: getAccessToken() }), transports: ['websocket', 'polling'], withCredentials: true });
    let refreshing = false;
    const refreshAndReconnect = async () => {
      if (refreshing) return;
      refreshing = true;
      try {
        const result = await apiPost<{ accessToken: string }>('/auth/refresh');
        setAccessToken(result.accessToken);
        socket.connect();
      } catch { socket.disconnect(); }
      finally { refreshing = false; }
    };
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', (reason) => { setConnected(false); if (reason === 'io server disconnect') void refreshAndReconnect(); });
    socket.on('connect_error', (error: Error) => {
      setConnected(false);
      if (/token|session|sign in|workspace/i.test(error.message)) void refreshAndReconnect();
    });
    socket.on(`${channel}:event`, (event: BranchEvent) => { if (event.branchId === branchId) handler.current(event); });
    return () => { socket.removeAllListeners(); socket.disconnect(); };
  }, [branchId, channel]);
  return connected;
}
