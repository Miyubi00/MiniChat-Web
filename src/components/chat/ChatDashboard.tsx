import React, { useState, useEffect, useRef } from 'react';
import { NavRail } from './NavRail';
import { Sidebar } from './Sidebar';
import { StarredMessagesPanel } from './StarredMessagesPanel';
import { ChatPane } from './ChatPane';
import { ContactInfoPanel } from './ContactInfoPanel';
import type { ConversationItem, Message, StarredMessageItem, UserSummary } from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';

export const ChatDashboard: React.FC = () => {
  const { user } = useAuth();

  // Read initial URL query parameters
  const initialParams = new URLSearchParams(window.location.search);
  const initialTab = initialParams.get('tab') === 'starred' ? 'starred' : 'chats';
  const initialMsgId = initialParams.get('msg');

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [starredMessages, setStarredMessages] = useState<StarredMessageItem[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationItem | null>(null);
  const [activeNavTab, setActiveNavTab] = useState<'chats' | 'starred'>(initialTab);
  const [typingMap, setTypingMap] = useState<Record<string, boolean>>({});
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [targetMessageId, setTargetMessageId] = useState<string | null>(initialMsgId);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState<number>(() => {
    const saved = localStorage.getItem('minichat_sidebar_width');
    return saved ? parseInt(saved, 10) : 360;
  });
  const [isResizing, setIsResizing] = useState(false);
  const selectedConversationRef = useRef<ConversationItem | null>(null);

  // Sync URL Query Parameters with browser history
  const updateUrlParams = (
    updates: {
      chat?: string | null;
      tab?: string | null;
      msg?: string | null;
      contact?: string | null;
      filter?: string | null;
    },
    usePushState = false
  ) => {
    const url = new URL(window.location.href);
    if (updates.chat !== undefined) {
      if (updates.chat) {
        url.searchParams.set('chat', updates.chat);
        url.searchParams.delete('c');
      } else {
        url.searchParams.delete('chat');
        url.searchParams.delete('c');
      }
    }
    if (updates.tab !== undefined) {
      if (updates.tab && updates.tab !== 'chats') {
        url.searchParams.set('tab', updates.tab);
      } else {
        url.searchParams.delete('tab');
      }
    }
    if (updates.msg !== undefined) {
      if (updates.msg) {
        url.searchParams.set('msg', updates.msg);
      } else {
        url.searchParams.delete('msg');
      }
    }
    if (updates.contact !== undefined) {
      if (updates.contact === '1') {
        url.searchParams.set('contact', '1');
      } else {
        url.searchParams.delete('contact');
      }
    }
    if (updates.filter !== undefined) {
      if (updates.filter && updates.filter !== 'ALL') {
        url.searchParams.set('filter', updates.filter.toLowerCase());
      } else {
        url.searchParams.delete('filter');
      }
    }

    const searchString = url.searchParams.toString();
    const newRelativePathQuery = url.pathname + (searchString ? '?' + searchString : '');
    if (usePushState) {
      window.history.pushState({}, '', newRelativePathQuery);
    } else {
      window.history.replaceState({}, '', newRelativePathQuery);
    }
  };

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      const newWidth = e.clientX - 68;
      if (newWidth >= 260 && newWidth <= 550) {
        setSidebarWidth(newWidth);
        localStorage.setItem('minichat_sidebar_width', newWidth.toString());
      }
    };

    const handleMouseUp = () => {
      if (isResizing) {
        setIsResizing(false);
      }
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  const fetchConversations = async () => {
    try {
      const res = await api.get('/conversations');
      const convList: ConversationItem[] = res.data || [];
      setConversations(convList);

      // Restore active chat from query params after fetch
      const params = new URLSearchParams(window.location.search);
      const targetChatId = params.get('chat') || params.get('c');
      if (targetChatId) {
        const match = convList.find((c) => c.id === targetChatId);
        if (match) {
          setSelectedConversation(match);
        }
      }
    } catch (e) {
      console.error('Failed to load conversations:', e);
    }
  };

  const fetchStarredMessages = async () => {
    try {
      const res = await api.get('/messages/starred');
      setStarredMessages(res.data || []);
    } catch (e) {
      console.error('Failed to load starred messages:', e);
    }
  };

  useEffect(() => {
    fetchConversations();
    fetchStarredMessages();
  }, []);

  // Listen for browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const chatParam = params.get('chat') || params.get('c');
      const tabParam = params.get('tab');
      const msgParam = params.get('msg');
      const contactParam = params.get('contact');

      if (tabParam === 'starred') {
        setActiveNavTab('starred');
      } else {
        setActiveNavTab('chats');
      }

      setTargetMessageId(msgParam || null);
      setShowContactInfo(contactParam === '1');

      if (chatParam) {
        const found = conversations.find((c) => c.id === chatParam);
        if (found) {
          setSelectedConversation(found);
        }
      } else {
        setSelectedConversation(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [conversations]);

  useEffect(() => {
    if (activeNavTab === 'starred') {
      fetchStarredMessages();
    }
  }, [activeNavTab]);

  // Global socket listeners for real-time conversation updates
  useEffect(() => {
    const handleIncomingMessage = (msg: Message) => {
      setConversations((prev) => {
        const index = prev.findIndex((c) => c.id === msg.conversationId);
        const isCurrentSelected = selectedConversationRef.current?.id === msg.conversationId;
        const isFromMe = msg.senderId === user?.id;

        if (index !== -1) {
          const targetConv = prev[index];
          const updatedConv: ConversationItem = {
            ...targetConv,
            latestMessage: msg,
            updatedAt: msg.createdAt,
            unreadCount: isCurrentSelected || isFromMe ? 0 : (targetConv.unreadCount || 0) + 1,
          };
          const rest = prev.filter((_, i) => i !== index);
          return [updatedConv, ...rest];
        }

        // If conversation not in list yet, refetch to include it
        fetchConversations();
        return prev;
      });
    };

    const handleConversationRead = (data: { conversationId: string; readerId: string; readAt: string }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === data.conversationId) {
            const isOtherUserReading = data.readerId !== user?.id;
            const updatedLatest = isOtherUserReading && c.latestMessage && c.latestMessage.senderId === user?.id
              ? { ...c.latestMessage, status: 'READ' as const }
              : c.latestMessage;
            return {
              ...c,
              unreadCount: data.readerId === user?.id ? 0 : c.unreadCount,
              latestMessage: updatedLatest,
            };
          }
          return c;
        })
      );
    };

    const handleMessageStatus = (data: { messageId: string; conversationId: string; status: 'DELIVERED' | 'READ'; deliveredAt?: string }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === data.conversationId && c.latestMessage && c.latestMessage.id === data.messageId) {
            return {
              ...c,
              latestMessage: {
                ...c.latestMessage,
                status: data.status,
              },
            };
          }
          return c;
        })
      );
    };

    const handleMessageDeleted = () => {
      fetchConversations();
      fetchStarredMessages();
    };

    const handleTypingUpdate = (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (data.userId !== user?.id) {
        setTypingMap((prev) => ({
          ...prev,
          [data.conversationId]: data.isTyping,
        }));
      }
    };

    const handleConversationFavorite = (data: { conversationId: string; isFavorite: boolean }) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === data.conversationId ? { ...c, isFavorite: data.isFavorite } : c))
      );
      if (selectedConversationRef.current?.id === data.conversationId) {
        setSelectedConversation((prev) => (prev ? { ...prev, isFavorite: data.isFavorite } : null));
      }
    };

    const handleMessageStarred = () => {
      fetchStarredMessages();
    };

    const handleMessageUnstarred = (data: { messageId: string }) => {
      setStarredMessages((prev) => prev.filter((m) => m.messageId !== data.messageId));
    };

    const handleConversationsResynced = () => {
      fetchConversations();
      fetchStarredMessages();
    };

    const handleMessageEdited = (msg: Message) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === msg.conversationId && c.latestMessage && (c.latestMessage.id === msg.id || c.latestMessage.id === msg.clientMessageId)) {
            return {
              ...c,
              latestMessage: {
                ...c.latestMessage,
                content: msg.content,
              },
            };
          }
          return c;
        })
      );
      setStarredMessages((prev) =>
        prev.map((s) => (s.messageId === msg.id ? { ...s, content: msg.content } : s))
      );
    };

    socketService.on('conversation:message', handleIncomingMessage);
    socketService.on('message:received', handleIncomingMessage);
    socketService.on('conversation:read', handleConversationRead);
    socketService.on('message:status', handleMessageStatus);
    socketService.on('message:deleted', handleMessageDeleted);
    socketService.on('message:edited', handleMessageEdited);
    socketService.on('typing:update', handleTypingUpdate);
    socketService.on('conversation:favorite', handleConversationFavorite);
    socketService.on('message:starred', handleMessageStarred);
    socketService.on('message:unstarred', handleMessageUnstarred);
    socketService.on('conversations:resynced', handleConversationsResynced);

    return () => {
      socketService.off('conversation:message', handleIncomingMessage);
      socketService.off('message:received', handleIncomingMessage);
      socketService.off('conversation:read', handleConversationRead);
      socketService.off('message:status', handleMessageStatus);
      socketService.off('message:deleted', handleMessageDeleted);
      socketService.off('message:edited', handleMessageEdited);
      socketService.off('typing:update', handleTypingUpdate);
      socketService.off('conversation:favorite', handleConversationFavorite);
      socketService.off('message:starred', handleMessageStarred);
      socketService.off('message:unstarred', handleMessageUnstarred);
      socketService.off('conversations:resynced', handleConversationsResynced);
    };
  }, [user?.id]);

  const handleStartChatWithUser = async (targetUser: UserSummary) => {
    try {
      const res = await api.post('/conversations', { userId: targetUser.id });
      const convData = res.data;
      const formattedConv: ConversationItem = {
        id: convData.id,
        unreadCount: 0,
        updatedAt: convData.updatedAt || new Date().toISOString(),
        isFavorite: convData.isFavorite ?? false,
        otherUser: convData.otherUser || targetUser,
        latestMessage: null,
      };

      setConversations((prev) => {
        const exists = prev.find((c) => c.id === formattedConv.id);
        if (exists) return prev;
        return [formattedConv, ...prev];
      });

      setSelectedConversation(formattedConv);
      updateUrlParams({ chat: formattedConv.id, msg: null });
    } catch (e) {
      alert('Gagal memulai percakapan');
    }
  };

  const handleToggleFavoriteConversation = (convId: string, isFav: boolean) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, isFavorite: isFav } : c))
    );
    if (selectedConversation && selectedConversation.id === convId) {
      setSelectedConversation((prev) => (prev ? { ...prev, isFavorite: isFav } : null));
    }
  };

  const handleUnstarMessage = async (messageId: string) => {
    try {
      await api.delete(`/messages/${messageId}/star`);
      setStarredMessages((prev) => prev.filter((m) => m.messageId !== messageId));
    } catch (e) {
      console.error('Failed to unstar message:', e);
    }
  };

  const handleSelectStarredMessage = (item: StarredMessageItem) => {
    setTargetMessageId(item.messageId);
    const existing = conversations.find((c) => c.id === item.conversationId);
    if (existing) {
      setSelectedConversation(existing);
      updateUrlParams({ chat: item.conversationId, msg: item.messageId, tab: 'chats' });
    } else if (item.otherUserId) {
      handleStartChatWithUser({
        id: item.otherUserId,
        username: item.otherUserName || 'Obrolan',
        displayName: item.otherUserName || 'Obrolan',
        avatarUrl: item.otherUserAvatarUrl || null,
      });
      updateUrlParams({ chat: item.conversationId, msg: item.messageId, tab: 'chats' });
    }
    setActiveNavTab('chats');
  };

  const handleResyncAllConversations = async () => {
    try {
      const res = await api.post('/conversations/resync-all');
      if (Array.isArray(res.data)) {
        setConversations(res.data);
      } else {
        await fetchConversations();
      }
      await fetchStarredMessages();
      setToastMessage('Riwayat obrolan berhasil disinkronkan kembali');
      setTimeout(() => setToastMessage(null), 3500);
    } catch (e) {
      console.error('Failed to resync conversations:', e);
      setToastMessage('Gagal menyinkronkan obrolan. Coba lagi.');
      setTimeout(() => setToastMessage(null), 3500);
    }
  };

  const totalUnreadCount = conversations.reduce((acc, curr) => acc + (curr.unreadCount || 0), 0);

  return (
    <div
      style={{
        display: 'flex',
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-app)',
        position: 'relative',
      }}
    >
      {/* Floating Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'absolute',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 9999,
            backgroundColor: 'var(--primary)',
            color: 'var(--primary-text-on)',
            padding: '10px 20px',
            borderRadius: 'var(--radius-full)',
            boxShadow: 'var(--shadow-lg)',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            animation: 'fadeIn 0.2s ease',
          }}
        >
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Column 1: Leftmost Navigation Rail */}
      <NavRail
        activeTab={activeNavTab}
        onTabChange={(tab) => {
          setActiveNavTab(tab);
          updateUrlParams({ tab });
        }}
        totalUnreadCount={totalUnreadCount}
      />

      {/* Column 2: Middle Chats List OR Starred Messages Panel */}
      {activeNavTab === 'starred' ? (
        <StarredMessagesPanel
          starredMessages={starredMessages}
          width={sidebarWidth}
          onUnstarMessage={handleUnstarMessage}
          onSelectMessage={handleSelectStarredMessage}
          onBackToChats={() => {
            setActiveNavTab('chats');
            updateUrlParams({ tab: 'chats' });
          }}
        />
      ) : (
        <Sidebar
          conversations={conversations}
          selectedConversationId={selectedConversation?.id || null}
          typingMap={typingMap}
          width={sidebarWidth}
          onSelectConversation={(conv) => {
            setSelectedConversation(conv);
            setTargetMessageId(null);
            updateUrlParams({ chat: conv.id, msg: null });
            // Mark conversation as read in sidebar state
            setConversations((prev) =>
              prev.map((c) => (c.id === conv.id ? { ...c, unreadCount: 0 } : c))
            );
          }}
          onStartChatWithUser={handleStartChatWithUser}
          onResyncConversations={handleResyncAllConversations}
        />
      )}

      {/* Resizable Divider between Section 2 and Section 3 */}
      <div
        onMouseDown={startResizing}
        title="Geser untuk memperlebar atau mempersempit panel"
        style={{
          width: '5px',
          cursor: 'col-resize',
          backgroundColor: isResizing ? 'var(--border-strong)' : 'var(--border-strong)',
          transition: 'background-color 0.15s ease',
          height: '100%',
          zIndex: 30,
          position: 'relative',
          flexShrink: 0,
        }}
        onMouseEnter={(e) => {
          if (!isResizing) e.currentTarget.style.backgroundColor = 'var(--primary)';
        }}
        onMouseLeave={(e) => {
          if (!isResizing) e.currentTarget.style.backgroundColor = 'var(--border-strong)';
        }}
      />

      {/* Column 3: Active Chat Room */}
      <ChatPane
        conversation={selectedConversation}
        onToggleContactInfo={() => {
          const nextState = !showContactInfo;
          setShowContactInfo(nextState);
          updateUrlParams({ contact: nextState ? '1' : null });
        }}
        isContactInfoOpen={showContactInfo}
        onCloseChat={() => {
          setSelectedConversation(null);
          setShowContactInfo(false);
          setTargetMessageId(null);
          updateUrlParams({ chat: null, msg: null, contact: null }, true);
        }}
        onToggleFavoriteConversation={handleToggleFavoriteConversation}
        targetMessageId={targetMessageId}
        onClearTargetMessageId={() => {
          setTargetMessageId(null);
          updateUrlParams({ msg: null });
        }}
      />

      {/* Column 4: Rightmost Contact Info Drawer Panel */}
      {showContactInfo && selectedConversation && (
        <ContactInfoPanel
          user={selectedConversation.otherUser}
          conversationId={selectedConversation.id}
          onClose={() => {
            setShowContactInfo(false);
            updateUrlParams({ contact: null });
          }}
        />
      )}
    </div>
  );
};
