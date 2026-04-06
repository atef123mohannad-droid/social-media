import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';
import api from '../lib/axios';
import { formatDistanceToNow } from 'date-fns';
import { ArrowLeft, Send, Loader2, UserCircle } from 'lucide-react';

export default function Chat() {
  const { userId } = useParams();
  const { authUser } = useAuthStore();
  const { registerMessageCallback, clearUnreadMessages } = useSocketStore();

  const [messages, setMessages] = useState([]);
  const [partner, setPartner] = useState(null);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  // Fetch messages & partner info
  useEffect(() => {
    const load = async () => {
      try {
        const [msgRes, userRes] = await Promise.all([
          api.get(`/messages/${userId}`),
          api.get(`/users/${userId}`), // fetches by ID won't work — fetch by username
        ]);
        setMessages(msgRes.data);
        // We'll get partner from the messages themselves
        if (msgRes.data.length > 0) {
          const msg = msgRes.data[0];
          setPartner(
            msg.sender._id === authUser._id ? msg.recipient : msg.sender
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    // Fetch partner info separately since we have their ID
    const loadPartner = async () => {
      try {
        const res = await api.get(`/messages/${userId}`);
        setMessages(res.data);
        if (res.data.length > 0) {
          const msg = res.data[0];
          setPartner(msg.sender._id === authUser._id ? msg.recipient : msg.sender);
        } else {
          // No messages yet — try to load via a separate user lookup by ID
          // We'll use a workaround: post a dummy search to get the user
          setPartner({ _id: userId, username: '...' });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };

    loadPartner();
    clearUnreadMessages();
  }, [userId, authUser._id, clearUnreadMessages]);

  // Load partner profile if not set from messages
  useEffect(() => {
    if (!partner || partner.username === '...') {
      // Try fetching from notification or conversation context - use messages endpoint
    }
  }, [partner]);

  // Register real-time message callback
  useEffect(() => {
    const unregister = registerMessageCallback((msg) => {
      // Only append if the message is from our current chat partner
      const isFromPartner =
        msg.sender._id === userId || msg.sender._id?.toString() === userId;
      if (isFromPartner) {
        setMessages((prev) => [...prev, msg]);
        if (!partner) setPartner(msg.sender);
      }
    });
    return unregister;
  }, [userId, registerMessageCallback, partner]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || isSending) return;

    const msgText = text.trim();
    setText('');
    setIsSending(true);

    // Optimistic UI — add message instantly
    const optimistic = {
      _id: `temp-${Date.now()}`,
      sender: { _id: authUser._id, username: authUser.username, profilePic: authUser.profilePic },
      recipient: { _id: userId },
      text: msgText,
      createdAt: new Date().toISOString(),
      read: false,
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await api.post(`/messages/${userId}`, { text: msgText });
      // Replace optimistic with real message
      setMessages((prev) => prev.map((m) => (m._id === optimistic._id ? res.data : m)));
      if (!partner) setPartner(res.data.recipient);
    } catch (error) {
      console.error(error);
      // Remove optimistic message on failure
      setMessages((prev) => prev.filter((m) => m._id !== optimistic._id));
      setText(msgText);
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  return (
    <div className="max-w-xl mx-auto flex flex-col" style={{ height: 'calc(100vh - 64px)' }}>
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-md sticky top-16 z-10">
        <Link to="/messages" className="p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>

        {partner?.profilePic ? (
          <img src={partner.profilePic} alt={partner.username} className="w-9 h-9 rounded-full object-cover" />
        ) : (
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shrink-0">
            <span className="text-white font-bold">{partner?.username?.[0]?.toUpperCase() || '?'}</span>
          </div>
        )}

        <div className="flex-1 min-w-0">
          <Link to={`/profile/${partner?.username}`} className="font-semibold hover:underline truncate block">
            {partner?.username || '...'}
          </Link>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading ? (
          <div className="flex justify-center mt-10">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3 opacity-60">
            <UserCircle className="w-14 h-14 text-gray-300 dark:text-gray-600" />
            <p className="font-medium text-gray-500 dark:text-gray-400">No messages yet</p>
            <p className="text-sm text-gray-400">Say hi! 👋</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.sender._id === authUser._id || msg.sender._id?.toString() === authUser._id;
            return (
              <div key={msg._id} className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                {!isMine && (
                  partner?.profilePic ? (
                    <img src={partner.profilePic} alt="" className="w-7 h-7 rounded-full object-cover shrink-0 mb-1" />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shrink-0 mb-1">
                      <span className="text-white text-xs font-bold">{partner?.username?.[0]?.toUpperCase()}</span>
                    </div>
                  )
                )}
                <div className={`max-w-[75%] group`}>
                  <div className={`px-4 py-2 rounded-2xl text-sm leading-relaxed break-words ${
                    isMine
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-bl-sm'
                  }`}>
                    {msg.text}
                  </div>
                  <p className={`text-[10px] text-gray-400 mt-1 opacity-0 group-hover:opacity-100 transition-opacity ${isMine ? 'text-right' : 'text-left'}`}>
                    {formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
        <form onSubmit={handleSend} className="flex items-center gap-2">
          {authUser?.profilePic ? (
            <img src={authUser.profilePic} className="w-8 h-8 rounded-full object-cover shrink-0" alt="" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shrink-0">
              <span className="text-white text-xs font-bold">{authUser?.username?.[0]?.toUpperCase()}</span>
            </div>
          )}
          <input
            ref={inputRef}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="input-field flex-1 rounded-full py-2 px-4 text-sm"
          />
          <button
            type="submit"
            disabled={!text.trim() || isSending}
            className="p-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-full transition-colors shrink-0"
          >
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
}
