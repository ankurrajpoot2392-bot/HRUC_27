import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationApi } from '../../api/notificationApi';
import type { NotificationItem } from '../types';

const POLL_INTERVAL_MS = 60_000;


function timeAgo(utcString: string): string {
  if (!utcString) return '';

  // Parse the UTC date string
  const utcDate = new Date(
    /(?:Z|[+-]\d{2}:\d{2})$/i.test(utcString)
      ? utcString
      : `${utcString}Z`
  );

  if (Number.isNaN(utcDate.getTime())) return '';

  const diff = Date.now() - utcDate.getTime();

  if (diff < 0) return 'just now';

  const mins = Math.floor(diff / 60_000);

  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;

  const hrs = Math.floor(mins / 60);

  if (hrs < 24) return `${hrs}h ago`;

  return `${Math.floor(hrs / 24)}d ago`;
}


// function timeAgo(utcString: string): string {
//   const diff = Date.now() - new Date(utcString).getTime();
//   const mins  = Math.floor(diff / 60_000);
//   if (mins < 1)  return 'just now';
//   if (mins < 60) return `${mins}m ago`;
//   const hrs = Math.floor(mins / 60);
//   if (hrs  < 24) return `${hrs}h ago`;
//   return `${Math.floor(hrs / 24)}d ago`;
// }

const NotificationBell: React.FC = () => {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);

  const [open,          setOpen]          = useState(false);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading,       setLoading]       = useState(false);
  const [loadError,     setLoadError]     = useState(false);

  const refreshCount = useCallback(async () => {
    try {
      const count = await notificationApi.getUnreadCount();
      setUnreadCount(count);
    } catch {
      // silent — badge not critical
    }
  }, []);

  // Poll unread count on mount and every POLL_INTERVAL_MS
  useEffect(() => {
    void refreshCount();
    const timer = setInterval(() => void refreshCount(), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [refreshCount]);

  // Close panel on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const handleOpen = async () => {
    if (open) { setOpen(false); return; }
    setOpen(true);
    setLoading(true);
    setLoadError(false);
    try {
      const items = await notificationApi.getNotifications(false);
      setNotifications(items);
      setUnreadCount(items.filter(n => !n.isRead).length);
    } catch (err) {
      console.error('[NotificationBell] failed to load notifications:', err);
      setNotifications([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleItemClick = async (n: NotificationItem) => {
    setOpen(false);
    if (!n.isRead) {
      try {
        await notificationApi.markAsRead(n.userNotificationId);
        setUnreadCount(c => Math.max(0, c - 1));
      } catch { /* non-critical */ }
    }
    // Use actionUrl stored in the DB if available, otherwise fall back to request detail route
    const destination = n.actionUrl ?? `/temporary-staffing/requests/${n.staffingRequestId}`;
    navigate(destination);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* non-critical */ }
  };

  return (
    <div ref={panelRef} className="relative">
      {/* Bell button */}
      <button
        type="button"
        onClick={() => void handleOpen()}
        className="relative flex size-9 shrink-0 items-center justify-center rounded-xl border-0 bg-transparent text-[#8c72f8] hover:bg-[#f3edf8] focus-visible:outline-2 focus-visible:outline-[#402060]"
        aria-label={unreadCount > 0 ? `${unreadCount} unread notifications` : 'Notifications'}
      >
        <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/>
          <path d="M10 21h4M12 2v1"/>
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-[#ef4444] text-[9px] font-bold leading-none text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute top-12 right-0 z-50 w-80 rounded-xl border border-solid border-[#e8eaf0] bg-white shadow-xl sm:w-120">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-solid border-[#f0f0f5] px-4 py-3">
            <span className="text-sm font-semibold text-[#253354]">Notifications</span>
            {notifications.some(n => !n.isRead) && (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="text-xs font-medium text-[#402060] hover:underline"
              >
                Mark all as read
              </button>
            )}
          </div>

          {/* Body */}
          <div className="max-h-80 overflow-y-auto">
            {loading && (
              <div className="px-4 py-6 text-center text-xs text-[#9ca3af]">Loading…</div>
            )}
            {!loading && loadError && (
              <div className="px-4 py-8 text-center text-xs text-[#ef4444]">Unable to load notifications</div>
            )}
            {!loading && !loadError && notifications.length === 0 && (
              <div className="px-4 py-8 text-center text-xs text-[#9ca3af]">No notifications</div>
            )}
            {!loading && !loadError && notifications.map(n => (
              <button
                key={n.userNotificationId}
                type="button"
                onClick={() => void handleItemClick(n)}
                className={`flex w-full cursor-pointer items-start gap-3 border-0 border-b border-solid border-[#f5f5f5] px-4 py-3 text-left last:border-0 hover:bg-[#fafbfc] ${!n.isRead ? 'bg-[#f8f5ff]' : 'bg-white'}`}
              >
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${!n.isRead ? 'bg-[#8c72f8]' : 'bg-transparent'}`} />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-xs font-semibold text-[#253354]">{n.title}</p>
                  <p className="mt-0.5 mb-0 text-xs leading-relaxed text-[#6b7280]">{n.message}</p>
                  <p className="mt-1 mb-0 text-[10px] text-[#9ca3af]">{timeAgo(n.createdUtc)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
