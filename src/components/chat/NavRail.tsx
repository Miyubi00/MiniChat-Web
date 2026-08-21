import React, { useState } from 'react';
import {
  MessageSquare,
  Star,
  Palette,
  Sun,
  Moon,
  LogOut,
  Check,
  UserCog,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme, THEME_PRESETS } from '../../context/ThemeContext';
import { EditProfileModal } from './EditProfileModal';

interface Props {
  activeTab: 'chats' | 'starred';
  onTabChange: (tab: 'chats' | 'starred') => void;
  totalUnreadCount: number;
}

export const NavRail: React.FC<Props> = ({
  activeTab,
  onTabChange,
  totalUnreadCount,
}) => {
  const { user, logout } = useAuth();
  const { mode, preset, setPreset, toggleMode } = useTheme();
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  return (
    <div
      style={{
        width: '64px',
        minWidth: '64px',
        height: '100%',
        backgroundColor: 'var(--bg-nav-rail)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '16px 0',
        zIndex: 50,
      }}
    >
      {/* Top Section: Navigation Icons + Theme Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', width: '100%', position: 'relative' }}>
        {/* Chats Tab (Active by default) */}
        <div style={{ position: 'relative', width: '100%', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => onTabChange('chats')}
            title="Obrolan"
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: activeTab === 'chats' ? 'var(--bg-active)' : 'transparent',
              color: activeTab === 'chats' ? 'var(--primary)' : 'var(--text-secondary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <MessageSquare size={22} fill={activeTab === 'chats' ? 'var(--primary)' : 'none'} color={activeTab === 'chats' ? 'transparent' : 'currentColor'} />
            {totalUnreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  right: '2px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: 800,
                  borderRadius: '99px',
                  padding: '1px 5px',
                  minWidth: '16px',
                  textAlign: 'center',
                  lineHeight: '14px',
                }}
              >
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </span>
            )}
          </button>
        </div>

        {/* Starred Messages Tab */}
        <button
          onClick={() => onTabChange('starred')}
          title="Pesan Berbintang"
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            backgroundColor: activeTab === 'starred' ? 'var(--bg-active)' : 'transparent',
            color: activeTab === 'starred' ? 'var(--primary)' : 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Star size={20} />
        </button>

        {/* Theme Color Presets Popover (Moved to Top Section) */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => {
              setShowThemeMenu(!showThemeMenu);
              setShowProfileMenu(false);
            }}
            title="Pilih Preset Warna"
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Palette size={20} />
          </button>

          {showThemeMenu && (
            <div
              style={{
                position: 'absolute',
                top: '0',
                left: '56px',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '14px',
                boxShadow: 'var(--shadow-lg)',
                padding: '10px',
                zIndex: 100,
                width: '190px',
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', padding: '2px 8px 8px' }}>
                WARNA TEMA
              </div>
              {THEME_PRESETS.map((p) => {
                const isSelected = preset === p.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      setPreset(p.id);
                      setShowThemeMenu(false);
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '8px',
                      borderRadius: '8px',
                      backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                      fontSize: '13px',
                      fontWeight: isSelected ? 700 : 500,
                      color: 'var(--text-primary)',
                      textAlign: 'left',
                      marginBottom: '2px',
                    }}
                  >
                    <span
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '50%',
                        backgroundColor: p.color,
                      }}
                    />
                    <span style={{ flex: 1 }}>{p.name}</span>
                    {isSelected && <Check size={14} color="var(--primary)" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Light / Dark Mode Toggle (Moved to Top Section) */}
        <button
          onClick={toggleMode}
          title={mode === 'light' ? 'Mode Gelap' : 'Mode Terang'}
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {mode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </div>

      {/* Bottom Section: User Profile Avatar (Standalone) */}
      <div style={{ position: 'relative' }}>
        <button
          onClick={() => {
            setShowProfileMenu(!showProfileMenu);
            setShowThemeMenu(false);
          }}
          title={user?.displayName || user?.username || 'Profil'}
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontWeight: 700,
            fontSize: '15px',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.username || 'User'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            (user?.displayName || user?.username || 'U')[0].toUpperCase()
          )}
        </button>

        {showProfileMenu && (
          <div
            style={{
              position: 'absolute',
              bottom: '0',
              left: '56px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              boxShadow: 'var(--shadow-lg)',
              padding: '12px',
              zIndex: 100,
              width: '210px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', paddingBottom: '10px', borderBottom: '1px solid var(--border)', marginBottom: '8px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '14px',
                  overflow: 'hidden',
                }}
              >
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={user.username || 'User'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  (user?.displayName || user?.username || 'U')[0].toUpperCase()
                )}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {user?.displayName || user?.username}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>@{user?.username}</div>
              </div>
            </div>

            <button
              onClick={() => {
                setShowProfileMenu(false);
                setIsEditProfileOpen(true);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-primary)',
                textAlign: 'left',
                marginBottom: '4px',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-input)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <UserCog size={16} color="var(--primary)" />
              <span>Edit Profil & Foto</span>
            </button>

            <button
              onClick={logout}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--danger)',
                textAlign: 'left',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--danger-bg)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <LogOut size={16} />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        )}
      </div>

      {/* Edit Profile Modal Dialog */}
      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
      />
    </div>
  );
};
