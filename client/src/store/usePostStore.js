import { create } from 'zustand';
import api from '../lib/axios';

export const usePostStore = create((set, get) => ({
  posts: [],
  isLoading: false,
  nextCursor: null,
  hasMore: true,
  authUserId: null,

  fetchFeed: async (cursor = null) => {
    // Prevent duplicate / concurrent fetches
    if (get().isLoading) return;

    set({ isLoading: true });

    try {
      const params = new URLSearchParams({ limit: 10 });
      if (cursor) params.set('before', cursor);

      const res = await api.get(`/posts/feed?${params}`);
      const { posts: newPosts, nextCursor, hasMore } = res.data;

      set((state) => ({
        posts: cursor ? [...state.posts, ...newPosts] : newPosts,
        nextCursor,
        hasMore,
        isLoading: false,
      }));
    } catch (error) {
      console.error('Fetch feed error:', error);
      set({ isLoading: false });
    }
  },

  createPost: async (postData) => {
    try {
      const res = await api.post('/posts', postData);
      set((state) => ({
        posts: [res.data, ...state.posts],
      }));
      return true;
    } catch (error) {
      console.error('Create post error:', error);
      return false;
    }
  },

  deletePost: async (postId) => {
    try {
      await api.delete(`/posts/${postId}`);
      set((state) => ({
        posts: state.posts.filter((post) => post._id !== postId),
      }));
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  },

  likePost: async (postId) => {
    const authUserId = get().authUserId;

    // Optimistic update — instant UI feedback before server responds
    set((state) => ({
      posts: state.posts.map((post) => {
        if (post._id !== postId) return post;
        const liked = post.likes?.includes(authUserId);
        return {
          ...post,
          likes: liked
            ? post.likes.filter((id) => id !== authUserId)
            : [...(post.likes || []), authUserId],
        };
      }),
    }));

    try {
      const res = await api.put(`/posts/${postId}/like`);
      // Reconcile with server truth
      set((state) => ({
        posts: state.posts.map((post) =>
          post._id === postId ? { ...post, likes: res.data.likes } : post
        ),
      }));
      return true;
    } catch (error) {
      console.error(error);
      // Rollback optimistic update
      set((state) => ({
        posts: state.posts.map((post) => {
          if (post._id !== postId) return post;
          const hasId = post.likes?.includes(authUserId);
          return {
            ...post,
            likes: hasId
              ? post.likes.filter((id) => id !== authUserId)
              : [...(post.likes || []), authUserId],
          };
        }),
      }));
      return false;
    }
  },

  commentOnPost: async (postId, text) => {
    try {
      const res = await api.post(`/posts/${postId}/comment`, { text });
      set((state) => ({
        posts: state.posts.map((post) =>
          post._id === postId ? { ...post, comments: res.data } : post
        ),
      }));
      return true;
    } catch (error) {
      console.error(error);
      return false;
    }
  },

  // Called once authUser is available so optimistic likes use the correct ID
  setAuthUserId: (id) => set({ authUserId: id }),
}));