import { useState, useRef, useEffect } from 'react';
import { usePostStore } from '../store/usePostStore';
import { useAuthStore } from '../store/useAuthStore';
import { ImagePlay, X, Loader2, Film } from 'lucide-react';

export default function CreatePostModal({ onClose }) {
  const [content, setContent] = useState('');
  const [mediaStr, setMediaStr] = useState(null);   // base64 string
  const [mediaType, setMediaType] = useState(null); // 'image' | 'video'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const { createPost } = usePostStore();
  const { authUser } = useAuthStore();

  // Focus textarea on open
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Close on Escape
  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleMediaChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');

    if (isVideo) {
      // For video: read as base64 directly (no canvas compression)
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaStr(reader.result);
        setMediaType('video');
      };
      reader.readAsDataURL(file);
    } else {
      // For images: compress via canvas
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new window.Image();
        img.onload = () => {
          const MAX_SIZE = 1000;
          const canvas = document.createElement('canvas');
          let { width, height } = img;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            if (width > height) { height = Math.round((height * MAX_SIZE) / width); width = MAX_SIZE; }
            else { width = Math.round((width * MAX_SIZE) / height); height = MAX_SIZE; }
          }
          canvas.width = width; canvas.height = height;
          canvas.getContext('2d').drawImage(img, 0, 0, width, height);
          setMediaStr(canvas.toDataURL('image/jpeg', 0.75));
          setMediaType('image');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() && !mediaStr) return;

    setIsSubmitting(true);
    const success = await createPost({ content, image: mediaStr });
    setIsSubmitting(false);

    if (success) onClose();
  };

  const canPost = (content.trim() || mediaStr) && !isSubmitting;

  return (
    // Backdrop
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(28,16,7,0.7)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      {/* Modal */}
      <div
        className="w-full max-w-lg flex flex-col rounded-3xl shadow-2xl"
        style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <h2 className="text-lg font-black gradient-text">Create Post</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl transition-colors"
            style={{ color: '#c4a882' }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-primary-light)'; e.currentTarget.style.color = 'var(--color-primary)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#c4a882'; }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1">
          <div className="p-5 flex items-start gap-3 flex-1">
            {/* Avatar */}
            {authUser?.profilePic ? (
              <img src={authUser.profilePic} alt="Me" className="w-10 h-10 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shrink-0">
                <span className="text-white font-bold">{authUser?.username?.[0]?.toUpperCase()}</span>
              </div>
            )}

            <div className="flex-1">
              <p className="font-semibold text-sm mb-1">{authUser?.username}</p>
              <textarea
                ref={textareaRef}
                className="w-full bg-transparent border-0 focus:ring-0 resize-none placeholder-gray-400 dark:placeholder-gray-500 text-base p-0 outline-none"
                placeholder="What's on your mind?"
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />

              {/* Media Preview */}
              {mediaStr && (
                <div className="relative mt-3 rounded-xl overflow-hidden bg-black">
                  {mediaType === 'video' ? (
                    <video
                      src={mediaStr}
                      controls
                      className="w-full max-h-72 object-contain rounded-xl"
                    />
                  ) : (
                    <img
                      src={mediaStr}
                      alt="Preview"
                      className="w-full max-h-72 object-cover rounded-xl"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => { setMediaStr(null); setMediaType(null); }}
                    className="absolute top-2 right-2 p-1.5 bg-gray-900/70 hover:bg-gray-900/90 rounded-full text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                  <span className="absolute bottom-2 left-2 text-xs bg-gray-900/60 text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                    {mediaType === 'video' ? <Film className="w-3 h-3" /> : <ImagePlay className="w-3 h-3" />}
                    {mediaType === 'video' ? 'Video' : 'Photo'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="px-5 py-3 flex items-center justify-between" style={{ borderTop: '1px solid var(--color-border)' }}>
            {/* Photo & Video picker */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 text-sm font-bold px-3 py-2 rounded-xl transition-colors"
              style={{ color: 'var(--color-primary)' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-primary-light)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
            >
              <ImagePlay className="w-5 h-5" />
              Photo &amp; Video
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleMediaChange}
              accept="image/*,video/*"
              className="hidden"
            />

            <button
              type="submit"
              disabled={!canPost}
              className="btn-primary rounded-2xl px-6 py-2 disabled:opacity-40"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin mx-2" /> : 'Post'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
