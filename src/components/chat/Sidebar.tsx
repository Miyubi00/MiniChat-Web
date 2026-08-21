import React, { useState, useEffect, useMemo } from 'react';
import { Search, UserPlus, Check, CheckCheck, MessageSquare, X, ArrowLeft, Loader2, User, Star, RotateCw } from 'lucide-react';
import type { ConversationItem, UserSummary } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

interface Props {
  conversations: ConversationItem[];
  selectedConversationId: string | null;
  typingMap?: Record<string, boolean>;
  width?: number;
  onSelectConversation: (conv: ConversationItem) => void;
  onStartChatWithUser: (user: UserSummary) => void;
  onResyncConversations?: () => Promise<void> | void;
}

type FilterTab = 'ALL' | 'UNREAD' | 'FAVORITES';

export const Sidebar: React.FC<Props> = ({
  conversations,
  selectedConversationId,
  typingMap = {},
  width,
  onSelectConversation,
  onStartChatWithUser,
  onResyncConversations,
}) => {
  const { user } = useAuth();

  const getInitialFilter = (): FilterTab => {
    if (typeof window === 'undefined') return 'ALL';
    const f = new URLSearchParams(window.location.search).get('filter')?.toUpperCase();
    if (f === 'UNREAD') return 'UNREAD';
    if (f === 'FAVORITES') return 'FAVORITES';
    return 'ALL';
  };

  const getInitialViewMode = (): 'CHATS' | 'NEW_CHAT' => {
    if (typeof window === 'undefined') return 'CHATS';
    const params = new URLSearchParams(window.location.search);
    return params.get('view') === 'new-chat' || params.get('tab') === 'new' ? 'NEW_CHAT' : 'CHATS';
  };

  const [viewMode, setViewMode] = useState<'CHATS' | 'NEW_CHAT'>(getInitialViewMode);
  const [isSyncing, setIsSyncing] = useState(false);

  // Chats list filtering
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>(getInitialFilter);

  // New chat user search
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState<UserSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const updateFilterTab = (tab: FilterTab) => {
    setFilterTab(tab);
    const url = new URL(window.location.href);
    if (tab === 'ALL') {
      url.searchParams.delete('filter');
    } else {
      url.searchParams.set('filter', tab.toLowerCase());
    }
    const searchString = url.searchParams.toString();
    window.history.replaceState({}, '', url.pathname + (searchString ? '?' + searchString : ''));
  };

  const updateViewMode = (mode: 'CHATS' | 'NEW_CHAT') => {
    setViewMode(mode);
    const url = new URL(window.location.href);
    if (mode === 'NEW_CHAT') {
      url.searchParams.set('view', 'new-chat');
    } else {
      url.searchParams.delete('view');
    }
    const searchString = url.searchParams.toString();
    window.history.pushState({}, '', url.pathname + (searchString ? '?' + searchString : ''));
  };

  useEffect(() => {
    const handlePopState = () => {
      setFilterTab(getInitialFilter());
      setViewMode(getInitialViewMode());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const unreadTotal = useMemo(
    () => conversations.filter((c) => c.unreadCount > 0).length,
    [conversations]
  );
  const favoritesTotal = useMemo(
    () => conversations.filter((c) => c.isFavorite).length,
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return conversations.filter((c) => {
      if (q) {
        const name = c.otherUser.displayName || c.otherUser.username;
        const matchesSearch =
          name.toLowerCase().includes(q) ||
          c.otherUser.username.toLowerCase().includes(q);
        if (!matchesSearch) return false;
      }

      if (filterTab === 'UNREAD') {
        return c.unreadCount > 0;
      }
      if (filterTab === 'FAVORITES') {
        return c.isFavorite === true;
      }
      return true;
    });
  }, [conversations, searchQuery, filterTab]);

  // Debounced User Search
  useEffect(() => {
    if (viewMode !== 'NEW_CHAT') return;
    const trimmed = userQuery.trim();
    if (!trimmed) {
      setUserResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/users/search?q=${encodeURIComponent(trimmed)}`);
        setUserResults(res.data || []);
      } catch (e) {
        setUserResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [userQuery, viewMode]);

  const handleUserClick = (targetUser: UserSummary) => {
    onStartChatWithUser(targetUser);
    updateViewMode('CHATS');
    setUserQuery('');
    setUserResults([]);
  };

  const formatChatTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) {
        return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'numeric', year: 'numeric' });
    } catch (e) {
      return '';
    }
  };

  const handleResync = async () => {
    if (!onResyncConversations || isSyncing) return;
    setIsSyncing(true);
    try {
      await onResyncConversations();
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  return (
    <div
      style={{
        width: width ? `${width}px` : '360px',
        minWidth: '260px',
        maxWidth: '550px',
        height: '100%',
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        zIndex: 10,
        boxSizing: 'border-box',
        flexShrink: 0,
      }}
    >
      {viewMode === 'NEW_CHAT' ? (
        /* ============================================================ */
        /* VIEW: NEW CHAT / USER SEARCH                                 */
        /* ============================================================ */
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          {/* Top Bar Header with Back Button */}
          <div
            style={{
              padding: '16px',
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-text-on)',
              display: 'flex',
              alignItems: 'center',
              gap: '16px',
            }}
          >
            <button
              onClick={() => {
                setViewMode('CHATS');
                setUserQuery('');
                setUserResults([]);
              }}
              title="Kembali ke Daftar Chat"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={20} />
            </button>
            <h1 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Chat Baru
            </h1>
          </div>

          {/* Search Input for Users */}
          <div style={{ padding: '12px 16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '10px',
                padding: '0 12px',
                height: '40px',
                border: '1px solid var(--border-subtle)',
              }}
            >
              <Search size={16} color="var(--text-muted)" style={{ marginRight: '8px', flexShrink: 0 }} />
              <input
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Cari pengguna berdasarkan username/nama"
                autoFocus
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  fontSize: '14px',
                  color: 'var(--text-primary)',
                }}
              />
              {userQuery && (
                <button
                  onClick={() => setUserQuery('')}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '2px',
                  }}
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* User Search Results List */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {isSearching ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px' }}>
                <Loader2 className="animate-spin" size={24} color="var(--primary)" />
              </div>
            ) : userResults.length > 0 ? (
              userResults.map((u) => (
                <div
                  key={u.id}
                  onClick={() => handleUserClick(u)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px 16px',
                    cursor: 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                >
                  {/* User Avatar */}
                  <div
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--bg-input)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt={u.displayName || u.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <User size={20} color="var(--text-muted)" />
                    )}
                  </div>

                  {/* Name and Username */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {u.displayName || u.username}
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      @{u.username}
                    </div>
                  </div>
                </div>
              ))
            ) : userQuery ? (
              <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                Tidak ada pengguna ditemukan
              </div>
            ) : (
              <div style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                Ketik nama atau username untuk mencari pengguna MiniChat
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ============================================================ */
        /* VIEW: MAIN CHATS LIST (Default View)                         */
        /* ============================================================ */
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          {/* Chats Column Header */}
          <div
            style={{
              height: '56px',
              padding: '0 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxSizing: 'border-box',
              flexShrink: 0,
            }}
          >
            <h1
              style={{
                fontSize: '20px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                letterSpacing: '-0.2px',
                margin: 0,
              }}
            >
              Chats
            </h1>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              {onResyncConversations && (
                <button
                  onClick={handleResync}
                  disabled={isSyncing}
                  title="Sinkronkan Ulang Riwayat Obrolan"
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: isSyncing ? 'var(--primary)' : 'var(--text-primary)',
                    backgroundColor: 'transparent',
                    border: 'none',
                    cursor: isSyncing ? 'default' : 'pointer',
                    transition: 'background-color 0.15s ease',
                  }}
                  onMouseEnter={(e) => { if (!isSyncing) e.currentTarget.style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={(e) => { if (!isSyncing) e.currentTarget.style.backgroundColor = 'transparent'; }}
                >
                  <RotateCw size={17} className={isSyncing ? 'animate-spin' : ''} />
                </button>
              )}

              <button
                onClick={() => updateViewMode('NEW_CHAT')}
                title="Mulai Chat Baru"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-primary)',
                  backgroundColor: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <UserPlus size={19} />
              </button>
            </div>
          </div>

          {/* Search Bar - Balanced & Spacious Vertical Padding */}
          <div style={{ padding: '4px 16px 12px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                backgroundColor: 'var(--bg-input)',
                borderRadius: '10px',
                padding: '0 12px',
                height: '36px',
                border: '1px solid var(--border-subtle)',
                boxSizing: 'border-box',
              }}
            >
              <Search size={15} color="var(--text-muted)" style={{ marginRight: '8px', flexShrink: 0 }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari atau mulai chat baru"
                style={{
                  width: '100%',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--text-primary)',
                  fontSize: '13px',
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  style={{
                    color: 'var(--text-muted)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          {/* WhatsApp Filter Chips Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '0 16px 12px',
              borderBottom: '1px solid var(--border)',
              overflowX: 'auto',
            }}
          >
            {/* Filter: Semua */}
            <button
              onClick={() => updateFilterTab('ALL')}
              style={{
                padding: '5px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '12px',
                fontWeight: 700,
                backgroundColor: filterTab === 'ALL' ? 'var(--bg-chip-active)' : 'var(--bg-chip)',
                color: filterTab === 'ALL' ? 'var(--text-chip-active)' : 'var(--text-secondary)',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              Semua
            </button>

            {/* Filter: Belum Dibaca */}
            <button
              onClick={() => updateFilterTab('UNREAD')}
              style={{
                padding: '5px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '12px',
                fontWeight: 700,
                backgroundColor: filterTab === 'UNREAD' ? 'var(--bg-chip-active)' : 'var(--bg-chip)',
                color: filterTab === 'UNREAD' ? 'var(--text-chip-active)' : 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Belum Dibaca</span>
              {unreadTotal > 0 && (
                <span
                  style={{
                    backgroundColor: filterTab === 'UNREAD' ? 'rgba(0, 0, 0, 0.2)' : 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '10px',
                    fontWeight: 800,
                    borderRadius: '99px',
                    padding: '1px 6px',
                  }}
                >
                  {unreadTotal}
                </span>
              )}
            </button>

            {/* Filter: Favorit */}
            <button
              onClick={() => updateFilterTab('FAVORITES')}
              style={{
                padding: '5px 12px',
                borderRadius: 'var(--radius-full)',
                fontSize: '12px',
                fontWeight: 700,
                backgroundColor: filterTab === 'FAVORITES' ? 'var(--bg-chip-active)' : 'var(--bg-chip)',
                color: filterTab === 'FAVORITES' ? 'var(--text-chip-active)' : 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <Star size={12} fill={filterTab === 'FAVORITES' ? 'currentColor' : '#F59E0B'} color={filterTab === 'FAVORITES' ? 'currentColor' : '#F59E0B'} />
              <span>Favorit</span>
              {favoritesTotal > 0 && (
                <span
                  style={{
                    backgroundColor: filterTab === 'FAVORITES' ? 'rgba(0, 0, 0, 0.2)' : 'rgba(245, 158, 11, 0.18)',
                    color: filterTab === 'FAVORITES' ? '#FFFFFF' : '#D97706',
                    fontSize: '10px',
                    fontWeight: 800,
                    borderRadius: '99px',
                    padding: '1px 6px',
                  }}
                >
                  {favoritesTotal}
                </span>
              )}
            </button>
          </div>

          {/* Conversations List */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px 6px' }}>
            {filteredConversations.length > 0 ? (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === selectedConversationId;
                const other = conv.otherUser;
                const latest = conv.latestMessage;
                const isMe = latest?.senderId === user?.id;

                return (
                  <div
                    key={conv.id}
                    onClick={() => onSelectConversation(conv)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: '10px 12px',
                      borderRadius: '12px',
                      marginBottom: '2px',
                      cursor: 'pointer',
                      backgroundColor: isSelected ? 'var(--bg-active)' : 'transparent',
                      transition: 'background-color 0.15s ease',
                      gap: '12px',
                    }}
                  >
                    {/* Contact Avatar */}
                    <div
                      style={{
                        position: 'relative',
                        width: '46px',
                        height: '46px',
                        borderRadius: '50%',
                        backgroundColor: 'var(--primary-container)',
                        color: 'var(--primary)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        flexShrink: 0,
                        overflow: 'hidden',
                      }}
                    >
                      {other.avatarUrl ? (
                        <img src={other.avatarUrl} alt={other.username} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        (other.displayName || other.username)[0].toUpperCase()
                      )}
                    </div>

                    {/* Contact Info & Latest Message */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <span
                            style={{
                              fontSize: '14px',
                              fontWeight: conv.unreadCount > 0 ? 800 : 600,
                              color: 'var(--text-primary)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {other.displayName || other.username}
                          </span>
                          {conv.isFavorite && (
                            <Star size={13} fill="#F59E0B" color="#F59E0B" style={{ flexShrink: 0 }} />
                          )}
                        </div>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: conv.unreadCount > 0 ? 700 : 500,
                            color: conv.unreadCount > 0 ? 'var(--primary)' : 'var(--text-muted)',
                          }}
                        >
                          {formatChatTime(latest?.createdAt || conv.updatedAt)}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '13px',
                            color: conv.unreadCount > 0 ? 'var(--text-primary)' : 'var(--text-secondary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            fontWeight: conv.unreadCount > 0 ? 600 : 400,
                          }}
                        >
                          {typingMap[conv.id] ? (
                            <span style={{ color: 'var(--primary)', fontWeight: 600, fontStyle: 'italic' }}>
                              sedang mengetik...
                            </span>
                          ) : (
                            <>
                              {isMe && latest && (
                                <span>
                                  {latest.status === 'READ' ? (
                                    <CheckCheck size={14} color="var(--primary)" />
                                  ) : latest.status === 'DELIVERED' ? (
                                    <CheckCheck size={14} color="var(--text-muted)" />
                                  ) : (
                                    <Check size={14} color="var(--text-muted)" />
                                  )}
                                </span>
                              )}
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {(latest?.mediaType === 'AUDIO' || latest?.mediaType === 'VOICE_NOTE') ? 'Pesan suara' : (latest?.mediaType === 'IMAGE' ? 'Foto' : latest?.content || (latest?.fileName ? 'Lampiran' : 'Mulai percakapan'))}
                              </span>
                            </>
                          )}
                        </div>

                        {conv.unreadCount > 0 && (
                          <span
                            style={{
                              backgroundColor: 'var(--primary)',
                              color: '#FFFFFF',
                              fontSize: '11px',
                              fontWeight: 800,
                              borderRadius: '99px',
                              padding: '1px 7px',
                              marginLeft: '8px',
                              flexShrink: 0,
                            }}
                          >
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <MessageSquare size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                  {filterTab === 'UNREAD' ? 'Tidak ada pesan belum dibaca' : 'Belum ada obrolan'}
                </div>
                <div style={{ fontSize: '12px', marginTop: '4px' }}>
                  Klik tombol kontak di atas untuk memulai obrolan baru
                </div>
                {onResyncConversations && (
                  <button
                    onClick={handleResync}
                    disabled={isSyncing}
                    style={{
                      marginTop: '16px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 16px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border)',
                      fontSize: '13px',
                      fontWeight: 600,
                      color: 'var(--primary)',
                      cursor: isSyncing ? 'default' : 'pointer',
                    }}
                  >
                    <RotateCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                    <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Ulang Riwayat'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
