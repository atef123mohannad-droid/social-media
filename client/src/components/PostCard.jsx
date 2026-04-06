import { useState, memo } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { usePostStore } from '../store/usePostStore';
import { formatDistanceToNow } from 'date-fns';
import { Heart, MessageCircle, Trash2, UserPlus, UserCheck, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../lib/axios';

// Avatar helper
function Avatar({ src, username, size = 10 }) {
  const colors = [
    'from-orange-400 to-pink-500',
    'from-pink-400 to-purple-500',
    'from-amber-400 to-orange-500',
    'from-rose-400 to-pink-600',
    'from-violet-400 to-purple-600',
  ];
  const idx = username ? username.charCodeAt(0) % colors.length : 0;
  return src ? (
    <img
      src={src}
      alt={username}
      loading="lazy"
      decoding="async"
      className={`w-${size} h-${size} rounded-full object-cover ring-2 ring-orange-100 dark:ring-orange-900`}
    />
  ) : (
    <div
      className={`w-${size} h-${size} rounded-full bg-gradient-to-br ${colors[idx]} flex items-center justify-center shrink-0`}
    >
      <span className="text-white font-bold text-sm">{username?.[0]?.toUpperCase()}</span>
    </div>
  );
}

const PostCard = memo(function PostCard({ post }) {
  const { authUser } = useAuthStore();
  const { likePost, deletePost, commentOnPost } = usePostStore();

  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState(post.comments || []);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [heartAnim, setHeartAnim] = useState(false);

  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const isLiked = post.likes?.includes(authUser._id);
  const isOwner = post.user._id === authUser._id;

  const handleLike = () => {
    setHeartAnim(true);
    setTimeout(() => setHeartAnim(false), 400);
    likePost(post._id);
  };

  const handleToggleComments = async () => {
    if (!showComments && !commentsLoaded) {
      setCommentsLoading(true);
      try {
        const res = await api.get(`/posts/${post._id}/comments`);
        setComments(res.data);
        setCommentsLoaded(true);
      } catch (err) {
        console.error(err);
      } finally {
        setCommentsLoading(false);
      }
    }
    setShowComments((prev) => !prev);
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const text = commentText;
    setCommentText('');

    const optimistic = {
      _id: `temp-${Date.now()}`,
      user: { _id: authUser._id, username: authUser.username, profilePic: authUser.profilePic },
      text,
      createdAt: new Date().toISOString(),
    };
    setComments((prev) => [...prev, optimistic]);

    try {
      const updated = await commentOnPost(post._id, text);
      if (updated) setCommentsLoaded(false);
    } catch {
      setComments((prev) => prev.filter((c) => c._id !== optimistic._id));
      setCommentText(text);
    }
  };

  const handleDelete = () => {
    if (window.confirm('Delete this post?')) deletePost(post._id);
  };

  const handleFollow = async () => {
    if (followLoading) return;
    setFollowLoading(true);
    try {
      await api.put(`/users/${post.user._id}/follow`);
      setIsFollowing((prev) => !prev);
    } catch (err) {
      console.error(err);
    } finally {
      setFollowLoading(false);
    }
  };

  return (
    <div className="card mb-5 page-enter" style={{ borderRadius: '24px' }}>
      {/* Header */}
      <div className="flex justify-between items-start mb-4">
        <Link to={`/profile/${post.user.username}`} className="flex items-center gap-3 group">
          <Avatar src={post.user.profilePic} username={post.user.username} size={10} />
          <div>
            <p className="font-bold text-sm group-hover:underline decoration-orange-400 underline-offset-2">
              {post.user.username}
            </p>
            <p className="text-xs" style={{ color: '#c4a882' }}>
              {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          {!isOwner && (
            <button
              onClick={handleFollow}
              disabled={followLoading}
              className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full border-2 transition-all disabled:opacity-50 ${
                isFollowing
                  ? 'border-orange-200 text-orange-500 bg-orange-50 hover:bg-red-50 hover:text-red-500 hover:border-red-200 dark:bg-orange-900/20 dark:border-orange-800'
                  : 'btn-primary text-xs py-1.5 border-transparent'
              }`}
            >
              {followLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isFollowing ? (
                <><UserCheck className="w-3.5 h-3.5" /> Following</>
              ) : (
                <><UserPlus className="w-3.5 h-3.5" /> Follow</>
              )}
            </button>
          )}
          {isOwner && (
            <button
              onClick={handleDelete}
              className="p-1.5 rounded-xl transition-all text-orange-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      {post.content && (
        <p className="mb-4 whitespace-pre-wrap leading-relaxed" style={{ color: '#3d1f0a' }}>
          <span className="dark:hidden">{post.content}</span>
          <span className="hidden dark:inline" style={{ color: '#f5dcc8' }}>{post.content}</span>
        </p>
      )}

      {post.image && (
        <div className="mb-4 rounded-2xl overflow-hidden">
          <img
            src={post.image}
            alt="Post"
            loading="lazy"
            decoding="async"
            className="w-full max-h-[480px] object-cover"
          />
        </div>
      )}

      {/* Actions */}
      <div
        className="flex items-center gap-6 pt-3 mt-1"
        style={{ borderTop: '1.5px solid var(--color-border)' }}
      >
        {/* Like */}
        <button
          onClick={handleLike}
          className="flex items-center gap-2 transition-all group"
        >
          <Heart
            className={`w-5 h-5 transition-all ${heartAnim ? 'heart-pop' : ''} ${
              isLiked ? 'fill-rose-500 text-rose-500' : 'text-orange-300 group-hover:text-rose-500'
            }`}
          />
          <span className={`text-sm font-semibold ${isLiked ? 'text-rose-500' : 'text-orange-400 group-hover:text-rose-500'}`}>
            {post.likes?.length || 0}
          </span>
        </button>

        {/* Comment */}
        <button
          onClick={handleToggleComments}
          className="flex items-center gap-2 transition-all group"
        >
          {commentsLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-orange-400" />
          ) : (
            <MessageCircle
              className={`w-5 h-5 transition-colors ${
                showComments ? 'fill-orange-400 text-orange-500' : 'text-orange-300 group-hover:text-orange-500'
              }`}
            />
          )}
          <span className={`text-sm font-semibold ${showComments ? 'text-orange-500' : 'text-orange-400 group-hover:text-orange-500'}`}>
            {post.comments?.length || comments.length}
          </span>
        </button>
      </div>

      {/* Comments panel */}
      {showComments && (
        <div className="mt-4 pt-4" style={{ borderTop: '1.5px solid var(--color-border)' }}>
          {/* Comment input */}
          <form onSubmit={handleCommentSubmit} className="flex items-center gap-2 mb-4">
            <Avatar src={authUser?.profilePic} username={authUser?.username} size={8} />
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Write a comment…"
              className="input-field flex-1 text-sm py-2.5"
            />
            <button
              type="submit"
              disabled={!commentText.trim()}
              className="btn-primary text-sm px-4 py-2 disabled:opacity-40"
            >
              Post
            </button>
          </form>

          {/* Comment list */}
          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {comments.map((comment, index) => (
              <div key={comment._id || index} className="flex gap-2.5">
                <Link to={`/profile/${comment.user?.username}`} className="shrink-0">
                  <Avatar src={comment.user?.profilePic} username={comment.user?.username} size={8} />
                </Link>
                <div
                  className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm flex-1"
                  style={{ background: 'var(--color-primary-light)', border: '1px solid var(--color-border)' }}
                >
                  <Link
                    to={`/profile/${comment.user?.username}`}
                    className="font-bold text-sm hover:underline decoration-orange-400"
                    style={{ color: '#c05010' }}
                  >
                    {comment.user?.username}
                  </Link>
                  <p className="text-sm mt-0.5" style={{ color: '#5a2e0a' }}>
                    <span className="dark:hidden">{comment.text}</span>
                    <span className="hidden dark:inline" style={{ color: '#f5dcc8' }}>{comment.text}</span>
                  </p>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-sm text-center py-3" style={{ color: '#c4a882' }}>
                No comments yet. Be the first! 🙌
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default PostCard;
