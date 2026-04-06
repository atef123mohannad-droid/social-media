import { Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { useSocketStore } from '../store/useSocketStore';
import { Home, User, Bell, LogOut, Moon, Sun, Search, MessageSquare, PlusSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import CreatePostModal from './CreatePost';

export default function Navbar() {
  const { authUser, logout } = useAuthStore();
  const { unreadCount, unreadMessages } = useSocketStore();
  const location = useLocation();
  const [darkMode, setDarkMode] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    if (
      localStorage.getItem('theme') === 'dark' ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ) {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };

  const navLinks = [
    { name: 'Home',          path: '/',                          icon: Home },
    { name: 'Search',        path: '/search',                    icon: Search },
    { name: 'Messages',      path: '/messages',                  icon: MessageSquare, badge: unreadMessages },
    { name: 'Profile',       path: `/profile/${authUser?.username}`, icon: User },
    { name: 'Notifications', path: '/notifications',             icon: Bell, badge: unreadCount },
  ];

  return (
    <>
      <nav className="fixed top-0 w-full z-50 transition-colors border-b"
        style={{
          background: 'rgba(255,248,243,0.85)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Dark mode override */}
        <style>{`.dark nav.fixed { background: rgba(26,18,16,0.88) !important; }`}</style>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">

            {/* Logo */}
            <Link to="/" className="flex items-center gap-2 group">
              <span className="text-2xl font-black gradient-text tracking-tight">Rovo</span>
            </Link>

            <div className="flex items-center gap-1">
              {navLinks.map(({ name, path, icon: Icon, badge }) => {
                const isActive = location.pathname === path;
                return (
                  <Link
                    key={name}
                    to={path}
                    id={`nav-${name.toLowerCase()}`}
                    title={name}
                    className="relative p-2.5 rounded-2xl transition-all duration-200"
                    style={{
                      color: isActive ? 'var(--color-primary)' : '#a16040',
                      background: isActive ? 'var(--color-primary-light)' : 'transparent',
                    }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--color-primary-light)'; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.5 : 2} />
                    {badge > 0 && (
                      <span
                        className="absolute top-1 right-1 text-white text-[9px] font-bold rounded-full h-[18px] min-w-[18px] px-1 flex items-center justify-center border-2 border-white dark:border-gray-900"
                        style={{ background: 'var(--grad-brand)' }}
                      >
                        {badge > 9 ? '9+' : badge}
                      </span>
                    )}
                  </Link>
                );
              })}

              {/* Create Post */}
              <button
                id="nav-create-post"
                title="Create Post"
                onClick={() => setShowCreateModal(true)}
                className="relative p-2.5 rounded-2xl transition-all duration-200"
                style={{ color: '#a16040' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-primary-light)'; e.currentTarget.style.color = 'var(--color-primary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#a16040'; }}
              >
                <PlusSquare className="w-[22px] h-[22px]" />
              </button>

              {/* Dark mode */}
              <button
                id="nav-theme-toggle"
                onClick={toggleTheme}
                title="Toggle theme"
                className="p-2.5 rounded-2xl transition-all duration-200"
                style={{ color: '#a16040' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--color-primary-light)'; e.currentTarget.style.color = 'var(--color-primary)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#a16040'; }}
              >
                {darkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Logout */}
              <button
                id="nav-logout"
                onClick={logout}
                title="Logout"
                className="p-2.5 rounded-2xl transition-all duration-200"
                style={{ color: '#a16040' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = '#fdf2f8'; e.currentTarget.style.color = '#ec4899'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#a16040'; }}
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {showCreateModal && <CreatePostModal onClose={() => setShowCreateModal(false)} />}
    </>
  );
}
