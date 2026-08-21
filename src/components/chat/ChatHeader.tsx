import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MoreVertical,
  Info,
  CheckSquare,
  Star,
  Trash2,
  XCircle,
  ChevronUp,
  ChevronDown,
  X,
} from 'lucide-react';
import type { UserSummary } from '../../types';

interface Props {
  other: UserSummary;
  isOtherTyping: boolean;
  isContactInfoOpen: boolean;
  onToggleContactInfo: () => void;
  isSearchActive: boolean;
  onToggleSearch: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchMatchesCount: number;
  currentMatchIndex: number;
  onPrevMatch: () => void;
  onNextMatch: () => void;
  onStartSelectionMode: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onOpenClearConfirm: () => void;
  onCloseChat?: () => void;
}

export const ChatHeader: React.FC<Props> = ({
  other,
  isOtherTyping,
  isContactInfoOpen,
  onToggleContactInfo,
  isSearchActive,
  onToggleSearch,
  searchQuery,
  onSearchChange,
  searchMatchesCount,
  currentMatchIndex,
  onPrevMatch,
  onNextMatch,
  onStartSelectionMode,
  isFavorite,
  onToggleFavorite,
  onOpenClearConfirm,
  onCloseChat,
}) => {
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    if (showMoreMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMoreMenu]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      {/* Active Chat Header - Exact 64px height for symmetrical horizontal alignment */}
      <div
        style={{
          height: '64px',
          padding: '0 20px',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        {/* Contact Info Trigger Area */}
        <div
          onClick={onToggleContactInfo}
          title="Klik untuk melihat info kontak"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: '10px',
            backgroundColor: isContactInfoOpen ? 'var(--bg-active)' : 'transparent',
            transition: 'background-color var(--transition-fast)',
          }}
          onMouseEnter={(e) => {
            if (!isContactInfoOpen) e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
          }}
          onMouseLeave={(e) => {
            if (!isContactInfoOpen) e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-container)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '17px',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {other.avatarUrl ? (
              <img
                src={other.avatarUrl}
                alt={other.username}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              (other.displayName || other.username)[0].toUpperCase()
            )}
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {other.displayName || other.username}
            </div>
            <div style={{ fontSize: '12px', color: isOtherTyping ? 'var(--primary)' : 'var(--text-muted)' }}>
              {isOtherTyping ? 'sedang mengetik...' : `@${other.username}`}
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', position: 'relative' }}>
          {/* Search Button */}
          <button
            type="button"
            onClick={onToggleSearch}
            title="Cari dalam Chat"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isSearchActive ? 'var(--primary)' : 'var(--text-secondary)',
              backgroundColor: isSearchActive ? 'var(--bg-active)' : 'transparent',
              cursor: 'pointer',
              border: 'none',
            }}
          >
            <Search size={18} />
          </button>

          {/* 3-Dots More Menu Button & Dropdown */}
          <div style={{ position: 'relative' }} ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => setShowMoreMenu(!showMoreMenu)}
              title="Menu Lainnya"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: showMoreMenu ? 'var(--primary)' : 'var(--text-secondary)',
                backgroundColor: showMoreMenu ? 'var(--bg-active)' : 'transparent',
                cursor: 'pointer',
                border: 'none',
              }}
            >
              <MoreVertical size={18} />
            </button>

            {/* WhatsApp Web 3-Dots Dropdown Menu */}
            {showMoreMenu && (
              <div
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  right: 0,
                  width: '210px',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  borderRadius: '12px',
                  boxShadow: 'var(--shadow-lg)',
                  padding: '6px',
                  zIndex: 100,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                {/* 1. Info Kontak */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onToggleContactInfo();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Info size={16} color="var(--primary)" />
                  <span>Info kontak</span>
                </button>

                {/* 2. Pilih Pesan */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onStartSelectionMode();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <CheckSquare size={16} />
                  <span>Pilih pesan</span>
                </button>

                {/* 3. Tambah / Hapus dari Favorit */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onToggleFavorite();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Star
                    size={16}
                    color={isFavorite ? '#EAB308' : 'var(--text-secondary)'}
                    fill={isFavorite ? '#EAB308' : 'none'}
                  />
                  <span>{isFavorite ? 'Hapus dari favorit' : 'Tambah ke favorit'}</span>
                </button>

                <div style={{ height: '1px', backgroundColor: 'var(--border)', margin: '4px 0' }} />

                {/* 4. Hapus Riwayat Chat */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onOpenClearConfirm();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--danger)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <Trash2 size={16} color="var(--danger)" />
                  <span>Hapus riwayat</span>
                </button>

                {/* 5. Tutup Obrolan */}
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    onCloseChat?.();
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    color: 'var(--text-secondary)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: 'transparent',
                    border: 'none',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  <XCircle size={16} />
                  <span>Tutup obrolan</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* In-Chat Search Bar */}
      {isSearchActive && (
        <div
          style={{
            padding: '10px 16px',
            backgroundColor: 'var(--bg-card)',
            borderBottom: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            boxSizing: 'border-box',
          }}
        >
          <Search size={16} color="var(--text-muted)" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Cari pesan di chat ini..."
            autoFocus
            style={{
              flex: 1,
              background: 'transparent',
              fontSize: '13px',
              color: 'var(--text-primary)',
              border: 'none',
              outline: 'none',
            }}
          />
          {searchQuery && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12px',
                color: 'var(--text-muted)',
              }}
            >
              <span>
                {searchMatchesCount > 0
                  ? `${currentMatchIndex + 1} dari ${searchMatchesCount}`
                  : '0 hasil'}
              </span>
              {searchMatchesCount > 0 && (
                <>
                  <button
                    type="button"
                    onClick={onPrevMatch}
                    title="Sebelumnya"
                    style={{ color: 'var(--text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                  >
                    <ChevronUp size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={onNextMatch}
                    title="Berikutnya"
                    style={{ color: 'var(--text-secondary)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                  >
                    <ChevronDown size={16} />
                  </button>
                </>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={onToggleSearch}
            title="Tutup pencarian"
            style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
};
