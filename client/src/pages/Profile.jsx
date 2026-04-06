import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import api from '../lib/axios';
import { Loader2, UserCircle, Edit3, Save, X, UserPlus, UserCheck, Users, MessageSquare } from 'lucide-react';

// Modal to show followers or following list
function UserListModal({ title, users, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-sm max-h-[70vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-700">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto flex-1">
          {users.length === 0 ? (
            <p className="text-center text-gray-500 py-10">No users yet.</p>
          ) : (
            users.map((user) => (
              <Link
                key={user._id}
                to={`/profile/${user.username}`}
                onClick={onClose}
                className="flex items-center space-x-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
              >
                {user.profilePic ? (
                  <img src={user.profilePic} alt={user.username} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <UserCircle className="w-10 h-10 text-gray-400" />
                )}
                <div>
                  <p className="font-semibold text-sm">{user.username}</p>
                  {user.bio && <p className="text-xs text-gray-500 line-clamp-1">{user.bio}</p>}
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { username } = useParams();
  const { authUser, updateProfile } = useAuthStore();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [modal, setModal] = useState(null); // 'followers' | 'following' | null

  const [bio, setBio] = useState('');
  const [profilePicStr, setProfilePicStr] = useState('');

  const isOwnProfile = authUser?.username === username;
  const isFollowing = profile?.followers?.some((f) => f._id === authUser?._id || f === authUser?._id);

  useEffect(() => {
    const fetchProfile = async () => {
      setIsLoading(true);
      try {
        const res = await api.get(`/users/${username}`);
        setProfile(res.data);
        setBio(res.data.bio || '');
      } catch (error) {
        console.error(error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, [username]);

  const handleFollowToggle = async () => {
    if (isFollowLoading) return;
    setIsFollowLoading(true);
    try {
      await api.put(`/users/${profile._id}/follow`);
      if (isFollowing) {
        setProfile((prev) => ({
          ...prev,
          followers: prev.followers.filter((f) => (f._id || f) !== authUser._id),
        }));
      } else {
        setProfile((prev) => ({
          ...prev,
          followers: [...prev.followers, { _id: authUser._id, username: authUser.username, profilePic: authUser.profilePic }],
        }));
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      const img = new window.Image();
      img.onload = () => {
        const MAX_SIZE = 400;
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > MAX_SIZE || height > MAX_SIZE) {
          if (width > height) { height = Math.round((height * MAX_SIZE) / width); width = MAX_SIZE; }
          else { width = Math.round((width * MAX_SIZE) / height); height = MAX_SIZE; }
        }
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        setProfilePicStr(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async () => {
    const data = { bio };
    if (profilePicStr) data.profilePic = profilePicStr;
    await updateProfile(data);
    setProfile((prev) => ({ ...prev, bio, profilePic: profilePicStr || prev.profilePic }));
    setIsEditing(false);
  };

  if (isLoading) {
    return <div className="flex justify-center mt-20"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>;
  }

  if (!profile) {
    return <div className="text-center mt-20 text-xl font-semibold">User not found</div>;
  }

  return (
    <div className="max-w-3xl mx-auto p-4 sm:p-0">
      {modal === 'followers' && (
        <UserListModal title={`Followers · ${profile.followers?.length || 0}`} users={profile.followers || []} onClose={() => setModal(null)} />
      )}
      {modal === 'following' && (
        <UserListModal title={`Following · ${profile.following?.length || 0}`} users={profile.following || []} onClose={() => setModal(null)} />
      )}

      <div className="card overflow-hidden">
        {/* Warm gradient cover */}
        <div className="h-36 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-16 rounded-t-3xl" style={{ background: 'var(--grad-brand)' }} />

        <div className="px-4 sm:px-6 relative">
          {/* Avatar + Buttons Row */}
          <div className="flex justify-between items-end -mt-20 mb-6">
            <div className="relative">
              {isEditing ? (
                <div className="relative w-28 h-28 rounded-full border-4 border-white dark:border-[#1a1210] bg-orange-50 overflow-hidden shadow-lg">
                  {profilePicStr || profile.profilePic ? (
                    <img src={profilePicStr || profile.profilePic} className="w-full h-full object-cover" alt="avatar" />
                  ) : (
                    <UserCircle className="w-full h-full text-gray-400" />
                  )}
                  <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center cursor-pointer text-white">
                    <Edit3 className="w-5 h-5 mb-1" />
                    <span className="text-xs font-semibold">Change</span>
                    <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                  </label>
                </div>
              ) : (
                profile.profilePic ? (
                  <img src={profile.profilePic} alt={profile.username} className="w-28 h-28 rounded-full border-4 border-white dark:border-[#1a1210] object-cover shadow-lg" />
                ) : (
                  <div className="w-28 h-28 rounded-full border-4 border-white dark:border-[#1a1210] shadow-lg flex items-center justify-center" style={{ background: 'var(--grad-brand)' }}>
                    <span className="text-white text-4xl font-black">{profile.username?.[0]?.toUpperCase()}</span>
                  </div>
                )
              )}
            </div>

            <div className="pb-2 flex gap-2">
              {isOwnProfile ? (
                isEditing ? (
                  <>
                    <button onClick={handleSaveProfile} className="btn-primary flex items-center gap-2 text-sm">
                      <Save className="w-4 h-4" /> Save
                    </button>
                    <button onClick={() => setIsEditing(false)} className="btn-ghost flex items-center gap-2 text-sm">
                      <X className="w-4 h-4" /> Cancel
                    </button>
                  </>
                ) : (
                  <button onClick={() => setIsEditing(true)} className="btn-ghost flex items-center gap-2 text-sm">
                    <Edit3 className="w-4 h-4" /> Edit Profile
                  </button>
                )
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleFollowToggle}
                    disabled={isFollowLoading}
                    className={`btn-primary flex items-center gap-2 text-sm ${isFollowing ? 'btn-ghost' : ''}`}
                  >
                    {isFollowLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      <><UserCheck className="w-4 h-4" /> Following</>
                    ) : (
                      <><UserPlus className="w-4 h-4" /> Follow</>
                    )}
                  </button>
                  <button
                    onClick={() => navigate(`/chat/${profile._id}`)}
                    className="btn-ghost flex items-center gap-2 text-sm"
                  >
                    <MessageSquare className="w-4 h-4" /> Message
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Name & Bio */}
          <div className="mb-4">
            <h1 className="text-2xl font-black">{profile.username}</h1>
            <p className="text-sm mt-0.5" style={{ color: '#c4a882' }}>{profile.email}</p>
          </div>

          <div className="mb-6 border-b border-gray-100 dark:border-gray-700 pb-6">
            {isEditing ? (
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                maxLength={160}
                placeholder="Write a bio..."
                rows={3}
                className="input-field w-full resize-none"
              />
            ) : (
              <p className="whitespace-pre-wrap text-gray-700 dark:text-gray-300">
                {profile.bio || <span className="text-gray-400 italic">No bio yet.</span>}
              </p>
            )}
          </div>

          {/* Followers / Following stats */}
          <div className="flex space-x-6 pb-4">
            <button
              onClick={() => setModal('following')}
              className="flex flex-col items-center group transition-all"
            >
              <span className="font-black text-xl group-hover:gradient-text transition-colors">{profile.following?.length || 0}</span>
              <span className="text-xs font-semibold flex items-center gap-1" style={{ color: '#c4a882' }}>
                <Users className="w-3.5 h-3.5" /> Following
              </span>
            </button>
            <button
              onClick={() => setModal('followers')}
              className="flex flex-col items-center group transition-all"
            >
              <span className="font-black text-xl group-hover:gradient-text transition-colors">{profile.followers?.length || 0}</span>
              <span className="text-xs font-semibold flex items-center gap-1" style={{ color: '#c4a882' }}>
                <Users className="w-3.5 h-3.5" /> Followers
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
