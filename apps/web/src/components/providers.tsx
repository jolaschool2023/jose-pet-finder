'use client';

import * as React from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import type { NotificationDto } from '@petfinder/shared';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import { AuthProvider, useAuth } from '@/components/auth/auth-provider';
import { Toaster } from '@/components/ui/toaster';
import { queryKeys } from '@/lib/query-keys';
import { getTokens } from '@/lib/tokens';

const WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'http://localhost:3001';

function SocketNotifications() {
  const { status } = useAuth();
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (status !== 'authenticated') return;
    const token = getTokens()?.accessToken;
    if (!token) return;

    const socket = io(WS_URL, {
      path: '/notifications',
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
    });

    socket.on('notification', (notification: NotificationDto) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
      toast(notification.title, { description: notification.body });
    });

    return () => {
      socket.removeAllListeners('notification');
      socket.disconnect();
    };
  }, [status, queryClient]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
          mutations: { retry: 0 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SocketNotifications />
        <Toaster />
        {children}
      </AuthProvider>
    </QueryClientProvider>
  );
}
