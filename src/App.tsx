import React from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './components/auth/AuthPage';
import { ProfileSetupScreen } from './components/auth/ProfileSetupScreen';
import { ChatDashboard } from './components/chat/ChatDashboard';
import { Loader2 } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div
        style={{
          width: '100vw',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--bg-app)',
          color: 'var(--text-secondary)',
        }}
      >
        <Loader2 className="animate-spin" size={40} color="var(--primary)" />
        <span style={{ marginTop: '16px', fontSize: '14px', fontWeight: 600 }}>Memuat MiniChat Web...</span>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <AuthPage />;
  }

  if (!user.isProfileComplete || !user.username || !user.displayName) {
    return <ProfileSetupScreen />;
  }

  return <ChatDashboard />;
};

export function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
