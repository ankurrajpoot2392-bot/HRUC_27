import type { NotificationItem } from '../shared/types';
import { apiClient } from './api-client';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

async function unwrap<T>(promise: Promise<ApiResponse<T>>): Promise<T> {
  const res = await promise;
  if (!res.success || res.data === undefined) {
    throw new Error(res.message ?? 'API request failed');
  }
  return res.data;
}

export const notificationApi = {
  getNotifications: (unreadOnly = false): Promise<NotificationItem[]> =>
    unwrap(apiClient.get<ApiResponse<NotificationItem[]>>(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`)),

  getUnreadCount: (): Promise<number> =>
    unwrap(apiClient.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count'))
      .then(d => d.unreadCount),

  /** @param userNotificationId  The per-recipient UserNotificationId (not the shared NotificationId). */
  markAsRead: (userNotificationId: number): Promise<void> =>
    unwrap(apiClient.post<ApiResponse<{ marked: boolean }>>(`/notifications/${userNotificationId}/mark-read`, {}))
      .then(() => undefined),

  markAllAsRead: (): Promise<number> =>
    unwrap(apiClient.post<ApiResponse<{ markedCount: number }>>('/notifications/mark-all-read', {}))
      .then(d => d.markedCount),
};
