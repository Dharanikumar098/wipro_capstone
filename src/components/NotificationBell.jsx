import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import BI from './BI';
import { useNotifications } from '../context/NotificationContext';

// Icon + colour per notification type
const TYPE_META = {
  ORDER_PLACED:       { icon: 'cart-check-fill',     bg: 'bg-blue-100',   ic: 'text-blue-600'   },
  ORDER_CONFIRMED:    { icon: 'check-circle-fill',   bg: 'bg-indigo-100', ic: 'text-indigo-600' },
  ORDER_PREPARING:    { icon: 'fire',                bg: 'bg-orange-100', ic: 'text-orange-600' },
  ORDER_READY:        { icon: 'box-seam-fill',       bg: 'bg-teal-100',   ic: 'text-teal-600'   },
  ORDER_OUT_FOR_DELIVERY: { icon: 'truck',           bg: 'bg-purple-100', ic: 'text-purple-600' },
  ORDER_DELIVERED:    { icon: 'bag-check-fill',      bg: 'bg-green-100',  ic: 'text-green-600'  },
  ORDER_CANCELLED:    { icon: 'x-circle-fill',       bg: 'bg-red-100',    ic: 'text-red-600'    },
  DELIVERY_ASSIGNED:  { icon: 'person-check-fill',   bg: 'bg-blue-100',   ic: 'text-blue-600'   },
  PAYMENT_RECEIVED:   { icon: 'credit-card-fill',    bg: 'bg-green-100',  ic: 'text-green-600'  },
  REFUND_INITIATED:   { icon: 'arrow-counterclockwise', bg: 'bg-yellow-100', ic: 'text-yellow-600' },
  PROMOTION:          { icon: 'tag-fill',            bg: 'bg-pink-100',   ic: 'text-pink-600'   },
  DEFAULT:            { icon: 'bell-fill',           bg: 'bg-gray-100',   ic: 'text-gray-500'   },
};

const getMeta = (type) => TYPE_META[type] || TYPE_META.DEFAULT;

const timeAgo = (dateStr) => {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins < 1)   return 'just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
};

const NotificationBell = ({ colorScheme = 'gray' }) => {
  const { notifications, unreadCount, markAllRead, fetchNotifications } = useNotifications();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleOpen = () => {
    setOpen(o => !o);
    if (!open) fetchNotifications(); // refresh on open
  };

  const handleMarkAll = async () => {
    await markAllRead();
  };

  // Bell colour classes
  const activeCls = colorScheme === 'orange'
    ? 'bg-orange-50 text-orange-600'
    : colorScheme === 'purple'
    ? 'bg-purple-50 text-purple-600'
    : colorScheme === 'blue'
    ? 'bg-blue-50 text-blue-600'
    : 'bg-gray-100 text-gray-700';

  return (
    <div className="relative" ref={panelRef}>
      {/* Bell button */}
      <button
        onClick={handleOpen}
        className={`relative p-2 rounded-lg transition ${open ? activeCls : 'text-gray-500 hover:bg-gray-100'}`}
        title="Notifications"
      >
        <BI icon={unreadCount > 0 ? 'bell-fill' : 'bell'} size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown panel */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <BI icon="bell-fill" size={16} className="text-orange-500" />
              <span className="font-bold text-gray-900 text-sm">Notifications</span>
              {unreadCount > 0 && (
                <span className="bg-red-500 text-white text-xs font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAll}
                className="text-xs text-orange-500 hover:text-orange-600 font-semibold transition"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-[360px] overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                <BI icon="bell-slash" size={36} className="mb-2 text-gray-300" />
                <p className="text-sm font-medium">No notifications yet</p>
                <p className="text-xs mt-1">We'll notify you about your orders</p>
              </div>
            ) : (
              notifications.map((n) => {
                const meta = getMeta(n.type);
                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition ${
                      !n.readFlag ? 'bg-blue-50/40' : ''
                    }`}
                  >
                    {/* Icon */}
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${meta.bg}`}>
                      <BI icon={meta.icon} size={16} className={meta.ic} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-semibold text-gray-800 leading-snug ${!n.readFlag ? 'font-bold' : ''}`}>
                        {n.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-snug">{n.message}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-gray-400">{timeAgo(n.createdAt)}</span>
                        {n.orderNumber && (
                          <Link
                            to={`/tracking/${n.orderNumber}`}
                            onClick={() => setOpen(false)}
                            className="text-[11px] text-orange-500 font-semibold hover:underline"
                          >
                            Track #{n.orderNumber}
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Unread dot */}
                    {!n.readFlag && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1.5" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-2.5 border-t border-gray-100 text-center">
              <span className="text-xs text-gray-400">Showing last {notifications.length} notifications</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationBell;
