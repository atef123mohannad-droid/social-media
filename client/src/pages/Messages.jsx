import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';
import api from '../lib/axios';
import { formatDistanceToNow } from 'date-fns';
import { UserCircle, MessageSquare, Loader2 } from 'lucide-react';

export default function Messages() {
  const { authUser } = useAuthStore();
  const { setUnreadMessages } = useSocketStore();
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const res = await api.get('/messages/conversations');
        setConversations(res.data);
        // Clear badge since user is viewing inbox
        const totalUnread = res.data.reduce((sum, c) => sum + c.unread, 0);
        setUnreadMessages(totalUnread);
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchConversations();
  }, [setUnreadMessages]);

  if (isLoading) {
    return (
      <div className="flex justify-center mt-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-0">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Messages</h1>
        <Link
          to="/search"
          className="text-sm text-blue-600 dark:text-blue-400 hover:underline font-medium"
        >
          + New Message
        </Link>
      </div>

      {conversations.length === 0 ? (
        <div className="card flex flex-col items-center justify-center py-16 text-center">
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
            <MessageSquare className="w-8 h-8 text-blue-400" />
          </div>
          <p className="font-semibold text-gray-700 dark:text-gray-300">No messages yet</p>
          <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
            Start a conversation by searching for a user
          </p>
          <Link to="/search" className="mt-4 btn-primary text-sm px-5 py-2">
            Find People
          </Link>
        </div>
      ) : (
        <div className="card p-0 divide-y divide-gray-100 dark:divide-gray-700 overflow-hidden">
          {conversations.map(({ partner, lastMessage, unread }) => (
            <Link
              key={partner._id}
              to={`/chat/${partner._id}`}
              className="flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors"
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                {partner.profilePic ? (
                  <img
                    src={partner.profilePic}
                    alt={partner.username}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {partner.username[0].toUpperCase()}
                    </span>
                  </div>
                )}
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline">
                  <p className={`font-semibold truncate ${unread > 0 ? 'text-gray-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                    {partner.username}
                  </p>
                  <span className="text-xs text-gray-400 shrink-0 ml-2">
                    {formatDistanceToNow(new Date(lastMessage.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className={`text-sm truncate mt-0.5 ${unread > 0 ? 'font-medium text-gray-800 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'}`}>
                  {lastMessage.sender._id === authUser._id ? (
                    <span className="text-gray-400">You: </span>
                  ) : null}
                  {lastMessage.text}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
