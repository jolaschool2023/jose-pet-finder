'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';
import { notificationsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { cn, formatRelativeDate, getErrorMessage } from '@/lib/utils';

export function NotificationsMenu() {
  const queryClient = useQueryClient();
  const [open, setOpen] = React.useState(false);
  const { data, isLoading } = useQuery({
    queryKey: queryKeys.notifications.all,
    queryFn: notificationsApi.list,
    enabled: open,
  });

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const notifications = data?.items ?? [];
  const unread = notifications.filter((item) => !item.isRead).length;

  return (
    <DropdownMenu.Root open={open} onOpenChange={setOpen}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          className="relative inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Notificaciones${unread ? `, ${unread} sin leer` : ''}`}
        >
          <Bell className="size-5" />
          {unread > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={10}
          className="z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border bg-popover p-2 shadow-soft"
        >
          <div className="flex items-center justify-between px-2 py-2">
            <p className="font-semibold">Notificaciones</p>
            {unread > 0 && <span className="text-xs text-muted-foreground">{unread} sin leer</span>}
          </div>
          <DropdownMenu.Separator className="my-1 h-px bg-border" />
          <div className="max-h-80 overflow-y-auto">
            {isLoading && <p className="px-2 py-6 text-center text-sm text-muted-foreground">Cargando…</p>}
            {!isLoading && notifications.length === 0 && (
              <p className="px-2 py-6 text-center text-sm text-muted-foreground">
                Aún no tienes notificaciones.
              </p>
            )}
            {notifications.map((notification) => (
              <DropdownMenu.Item
                key={notification.id}
                onSelect={(event) => {
                  event.preventDefault();
                  if (!notification.isRead) markRead.mutate(notification.id);
                }}
                className={cn(
                  'cursor-pointer rounded-lg px-2 py-3 outline-none transition-colors focus:bg-accent',
                  !notification.isRead && 'bg-accent/60',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-tight">{notification.title}</p>
                  <span className="shrink-0 text-[11px] text-muted-foreground">
                    {formatRelativeDate(notification.createdAt)}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{notification.body}</p>
                {notification.isRead && <CheckCheck className="mt-1 size-3.5 text-success" />}
              </DropdownMenu.Item>
            ))}
          </div>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
