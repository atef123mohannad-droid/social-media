import { useEffect, useRef, useCallback } from 'react';
import { usePostStore } from '../store/usePostStore';
import PostCard from '../components/PostCard';
import { Loader2, PlusSquare } from 'lucide-react';

export default function Home() {
  const { posts, fetchFeed, isLoading, hasMore, nextCursor } = usePostStore();
  const observer = useRef();

  // Initial load
  useEffect(() => {
    fetchFeed(null);
  }, [fetchFeed]);

  // Infinite scroll: when the last post enters the viewport, fetch next page
  const lastPostElementRef = useCallback(
    (node) => {
      if (isLoading) return;
      if (observer.current) observer.current.disconnect();
      observer.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && hasMore) {
          fetchFeed(nextCursor);
        }
      });
      if (node) observer.current.observe(node);
    },
    [isLoading, hasMore, fetchFeed, nextCursor]
  );

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-0">
      {/* Hint bar */}
      <div className="card mb-6 flex items-center gap-3 py-3 px-4 cursor-default opacity-70 hover:opacity-100 transition-opacity select-none">
        <PlusSquare className="w-6 h-6 text-blue-500 shrink-0" />
        <span className="text-gray-400 dark:text-gray-500 text-sm">
          Tap <strong className="text-blue-500">+</strong> in the navbar to share a photo or video
        </span>
      </div>

      <div className="space-y-6">
        {posts.map((post, index) => {
          const isLast = posts.length === index + 1;
          return (
            <div ref={isLast ? lastPostElementRef : null} key={post._id}>
              <PostCard post={post} />
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-center p-4">
            <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          </div>
        )}

        {!hasMore && posts.length > 0 && (
          <p className="text-center text-gray-500 dark:text-gray-400 py-4">
            You caught up on everything!
          </p>
        )}

        {!isLoading && posts.length === 0 && (
          <div className="text-center py-12">
            <h3 className="text-xl font-semibold mb-2">Welcome to your feed</h3>
            <p className="text-gray-500 dark:text-gray-400">
              Follow some people to start seeing posts here.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
