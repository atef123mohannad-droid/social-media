import { useEffect, useState } from 'react';
import { useSocketStore } from '../store/useSocketStore';
import api from '../lib/axios';
import { formatDistanceToNow } from 'date-fns';
import { UserCircle, Heart, MessageCircle, UserPlus, Loader2, BellOff, CheckCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Notifications() {
  const { notifications, setNotifications, markAsRead } = useSocketStore();
  const [isLoading, setIsLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchNotifications();
  }, [setNotifications]);

  const handleMarkAsRead = async (id, isRead) => {
    if (isRead) return;
    try {
      await api.put(`/notifications/${id}/read`);
      markAsRead(id);
    } catch (error) {
      console.error(error);
    }
  };

  const handleMarkAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.read);
    if (!unread.length) return;
    setMarkingAll(true);
    try {
      await Promise.all(unread.map((n) => api.put(`/notifications/${n._id}/read`)));
      unread.forEach((n) => markAsRead(n._id));
    } catch (error) {
      console.error(error);
    } finally {
      setMarkingAll(false);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'like':    return <span className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full"><Heart className="w-4 h-4 text-red-500 fill-current" /></span>;
      case 'comment': return <span className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-full"><MessageCircle className="w-4 h-4 text-blue-500 fill-current" /></span>;
      case 'follow':  return <span className="p-2 bg-green-100 dark:bg-green-900/30 rounded-full"><UserPlus className="w-4 h-4 text-green-500" /></span>;
      default:        return null;
    }
  };

  const getMessage = (type) => {
    switch (type) {
      case 'like':    return 'liked your post';
      case 'comment': return 'commented on your post';
      case 'follow':  return 'started following you';
      default:        return '';
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (isLoading) {
    return (
      <div className="flex justify-center mt-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-0">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">Notifications</h1>
          {unreadCount > 0 && (
            <span className="bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllAsRead}
            disabled={markingAll}
            className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium transition-colors disabled:opacity-50"
          >
            {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
            Mark all as read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="card text-center py-16 flex flex-col items-center gap-3">
          <BellOff className="w-12 h-12 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-500 dark:text-gray-400 font-medium">No notifications yet</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm">When people like, comment or follow you, you'll see it here.</p>
        </div>
      ) : (
        <div className="card divide-y divide-gray-100 dark:divide-gray-700 p-0 overflow-hidden">
          {notifications.map((notification) => (
            <div
              key={notification._id}
              className={`flex items-start gap-3 p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors ${
                !notification.read ? 'bg-blue-50/60 dark:bg-blue-900/10' : ''
              }`}
              onClick={() => handleMarkAsRead(notification._id, notification.read)}
            >
              {/* Avatar */}
              <Link
                to={`/profile/${notification.sender?.username}`}
                className="shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                {notification.sender?.profilePic ? (
                  <img
                    src={notification.sender.profilePic}
                    alt={notification.sender.username}
                    className="w-11 h-11 rounded-full object-cover border-2 border-white dark:border-gray-700"
                  />
                ) : (
                  <UserCircle className="w-11 h-11 text-gray-400" />
                )}
              </Link>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-900 dark:text-gray-100 leading-snug">
                  <Link
                    to={`/profile/${notification.sender?.username}`}
                    className="font-semibold hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {notification.sender?.username}
                  </Link>
                  {' '}
                  <span className="text-gray-600 dark:text-gray-300">{getMessage(notification.type)}</span>
                </p>

                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                  {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                </p>

                {notification.post?.content && (
                  <div className="mt-2 bg-gray-100 dark:bg-gray-700 px-3 py-1.5 rounded-lg text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                    {notification.post.content}
                  </div>
                )}
              </div>

              {/* Icon + unread dot */}
              <div className="shrink-0 flex flex-col items-center gap-2 pt-0.5">
                {getIcon(notification.type)}
                {!notification.read && (
                  <span className="w-2 h-2 bg-blue-500 rounded-full" />
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
