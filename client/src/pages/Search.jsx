import { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/axios';
import { Search, UserCircle, UserPlus, UserCheck, Loader2, Users } from 'lucide-react';

function UserCard({ user, authUserId }) {
  const [isFollowing, setIsFollowing] = useState(
    user.followers?.some((f) => (f._id || f) === authUserId)
  );
  const [loading, setLoading] = useState(false);

  const handleFollow = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await api.put(`/users/${user._id}/follow`);
      setIsFollowing((prev) => !prev);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-between p-4 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors rounded-xl group">
      <Link to={`/profile/${user.username}`} className="flex items-center gap-3 flex-1 min-w-0">
        {user.profilePic ? (
          <img
            src={user.profilePic}
            alt={user.username}
            className="w-12 h-12 rounded-full object-cover ring-2 ring-transparent group-hover:ring-blue-400 transition-all shrink-0"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center shrink-0">
            <span className="text-white font-bold text-lg">{user.username[0].toUpperCase()}</span>
          </div>
        )}
        <div className="min-w-0">
          <p className="font-semibold text-gray-900 dark:text-white truncate">{user.username}</p>
          {user.bio ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{user.bio}</p>
          ) : (
            <p className="text-sm text-gray-400 dark:text-gray-500 flex items-center gap-1">
              <Users className="w-3 h-3" />
              {user.followers?.length || 0} followers
            </p>
          )}
        </div>
      </Link>

      <button
        onClick={handleFollow}
        disabled={loading}
        className={`ml-3 shrink-0 flex items-center gap-1.5 text-sm font-semibold px-4 py-1.5 rounded-full border transition-all ${
          isFollowing
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600 hover:bg-red-50 hover:text-red-500 hover:border-red-300'
            : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700'
        } disabled:opacity-50`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : isFollowing ? (
          <><UserCheck className="w-4 h-4" /> Following</>
        ) : (
          <><UserPlus className="w-4 h-4" /> Follow</>
        )}
      </button>
    </div>
  );
}

export default function SearchPage() {
  const { authUser } = useAuthStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const debounceRef = useRef(null);

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) { setResults([]); setSearched(false); return; }
    setIsLoading(true);
    setSearched(true);
    try {
      const res = await api.get(`/users/search?q=${encodeURIComponent(q)}`);
      setResults(res.data);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(query), 350);
    return () => clearTimeout(debounceRef.current);
  }, [query, doSearch]);

  return (
    <div className="max-w-xl mx-auto p-4 sm:p-0">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1">Search People</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Find users and follow them</p>
      </div>

      {/* Search Input */}
      <div className="relative mb-6">
        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
          {isLoading ? (
            <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-gray-400" />
          )}
        </div>
        <input
          type="text"
          id="search-input"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username..."
          className="input-field pl-12 pr-4 py-3 text-base rounded-2xl shadow-sm"
        />
        {query && (
          <button
            onClick={() => { setQuery(''); setResults([]); setSearched(false); }}
            className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          >
            ✕
          </button>
        )}
      </div>

      {/* Results */}
      <div className="card p-0 overflow-hidden">
        {!searched && !query && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-blue-400" />
            </div>
            <p className="font-semibold text-gray-700 dark:text-gray-300">Find people to follow</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Start typing a username above</p>
          </div>
        )}

        {searched && !isLoading && results.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center mb-4">
              <UserCircle className="w-8 h-8 text-gray-400" />
            </div>
            <p className="font-semibold text-gray-700 dark:text-gray-300">No users found</p>
            <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Try a different username</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {results.map((user) => (
              <UserCard key={user._id} user={user} authUserId={authUser._id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
