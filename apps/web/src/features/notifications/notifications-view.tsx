'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Button, Card, EmptyState, ErrorState, LoadingState, StatusBadge } from '@/components/ui/primitives';
import { apiFetch } from '@/lib/api-client';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
}

export function NotificationsView() {
  const queryClient = useQueryClient();
  const query = useQuery<{ data: NotificationRow[]; unreadCount: number }>({
    queryKey: ['notifications', 'list'],
    queryFn: () => apiFetch<{ data: NotificationRow[]; unreadCount: number }>('/notifications'),
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['notifications', 'list'] });
    queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] });
  };

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: 'PATCH' }),
    onSuccess: invalidate,
  });

  const markAllMutation = useMutation({
    mutationFn: () => apiFetch('/notifications/read-all', { method: 'PATCH' }),
    onSuccess: invalidate,
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Notifications</h1>
          <p className="text-sm text-slate-600">
            Unread notifications: <strong>{query.data?.unreadCount ?? 0}</strong>
          </p>
        </div>
        {(query.data?.unreadCount ?? 0) > 0 ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllMutation.mutate()}
            disabled={markAllMutation.isPending}
          >
            Mark all as read
          </Button>
        ) : null}
      </div>

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Could not load notifications." />
      ) : (query.data?.data.length ?? 0) === 0 ? (
        <EmptyState
          title="You are all caught up"
          description="Notifications for applications, offers, milestones, technical services, and verification updates appear here."
        />
      ) : (
        <div className="space-y-3">
          {query.data?.data.map((n) => (
            <Card
              key={n.id}
              className={`p-4 ${n.isRead ? 'bg-white' : 'border-ocean-500/40 bg-ocean-50/40'}`}
            >
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={n.type} />
                    {!n.isRead ? (
                      <span className="rounded bg-ocean-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        NEW
                      </span>
                    ) : null}
                    <span className="text-xs text-slate-500">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-sm font-semibold text-navy-900">{n.title}</h2>
                  <p className="mt-0.5 text-sm text-slate-700">{n.body}</p>
                </div>
                <div className="flex items-center gap-2">
                  {n.linkUrl ? (
                    <Link
                      href={n.linkUrl}
                      className="rounded-lg border border-surface-border bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50"
                    >
                      Open
                    </Link>
                  ) : null}
                  {!n.isRead ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markReadMutation.mutate(n.id)}
                    >
                      Mark Read
                    </Button>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

