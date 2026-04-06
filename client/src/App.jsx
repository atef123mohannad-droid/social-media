import { useEffect, useState, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useSocketStore } from './store/useSocketStore';
import { usePostStore } from './store/usePostStore';
import { Loader2 } from 'lucide-react';

import Login from './pages/Login';
import Register from './pages/Register';
import Navbar from './components/Navbar';

// Lazy-load all authenticated pages — each becomes a separate JS chunk
// that is only downloaded when the user first navigates to that route.
const Home          = lazy(() => import('./pages/Home'));
const Profile       = lazy(() => import('./pages/Profile'));
const Notifications = lazy(() => import('./pages/Notifications'));
const SearchPage    = lazy(() => import('./pages/Search'));
const Messages      = lazy(() => import('./pages/Messages'));
const Chat          = lazy(() => import('./pages/Chat'));

// Minimal spinner shown while a lazy page chunk is being fetched
function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
    </div>
  );
}

function App() {
  const { authUser, checkAuth } = useAuthStore();
  const { connectSocket } = useSocketStore();
  const { setAuthUserId } = usePostStore();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const init = async () => {
      await checkAuth();
      setIsChecking(false);
    };
    init();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser) {
      connectSocket(authUser._id);
      setAuthUserId(authUser._id); // so optimistic likes know the current user
    }
  }, [authUser, connectSocket, setAuthUserId]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg)' }}>
        <Loader2 className="w-10 h-10 animate-spin" style={{ color: 'var(--color-primary)' }} />
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen transition-colors" style={{ background: 'var(--color-bg)', color: 'inherit' }}>
        {authUser && <Navbar />}
        <main className={authUser ? 'pt-16 max-w-4xl mx-auto' : ''}>
          {/* Suspense boundary catches lazy-loaded page chunks */}
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/"            element={authUser ? <Home />          : <Navigate to="/login" />} />
              <Route path="/login"       element={!authUser ? <Login />        : <Navigate to="/" />} />
              <Route path="/register"    element={!authUser ? <Register />     : <Navigate to="/" />} />
              <Route path="/profile/:username" element={authUser ? <Profile />      : <Navigate to="/login" />} />
              <Route path="/notifications"     element={authUser ? <Notifications /> : <Navigate to="/login" />} />
              <Route path="/search"      element={authUser ? <SearchPage />    : <Navigate to="/login" />} />
              <Route path="/messages"    element={authUser ? <Messages />      : <Navigate to="/login" />} />
              <Route path="/chat/:userId" element={authUser ? <Chat />         : <Navigate to="/login" />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </Router>
  );
}

export default App;
