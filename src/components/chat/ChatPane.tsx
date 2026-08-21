import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { MessageSquare } from 'lucide-react';
import type { ConversationItem, Message } from '../../types';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';
import { ChatHeader } from './ChatHeader';
import { SelectionActionBar } from './SelectionActionBar';
import { MessageList } from './MessageList';
import { MessageComposer } from './MessageComposer';
import { ClearHistoryModal } from './ClearHistoryModal';

interface Props {
  conversation: ConversationItem | null;
  onBack?: () => void;
  onToggleContactInfo?: () => void;
  isContactInfoOpen?: boolean;
  onCloseChat?: () => void;
  onToggleFavoriteConversation?: (convId: string, isFav: boolean) => void;
  targetMessageId?: string | null;
  onClearTargetMessageId?: () => void;
}

export const ChatPane: React.FC<Props> = ({
  conversation,
  onToggleContactInfo,
  isContactInfoOpen = false,
  onCloseChat,
  onToggleFavoriteConversation,
  targetMessageId,
  onClearTargetMessageId,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [editingMessage, setEditingMessage] = useState<Message | null>(null);

  // In-chat search state
  const [isSearchActive, setIsSearchActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);

  // Multi-message Selection state
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedMessageIds, setSelectedMessageIds] = useState<Set<string>>(new Set());

  // Starred / Favorite state
  const [isFavorite, setIsFavorite] = useState<boolean>(conversation?.isFavorite ?? false);

  // Clear History Modal state
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isClearing, setIsClearing] = useState(false);

  // Reply jump highlight state
  const [highlightedMessageId, setHighlightedMessageId] = useState<string | null>(null);
  const highlightTimeoutRef = useRef<any>(null);

  const messagesContainerRef = useRef<HTMLDivElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const otherTypingTimeoutRef = useRef<any>(null);
  const scrollTimerRef = useRef<any>(null);

  // Jump to target message from starred panel
  useEffect(() => {
    if (targetMessageId && !isLoading && messages.length > 0) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`msg-${targetMessageId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          setHighlightedMessageId(targetMessageId);
          if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
          highlightTimeoutRef.current = setTimeout(() => {
            setHighlightedMessageId(null);
            onClearTargetMessageId?.();
          }, 2500);
        }
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [targetMessageId, isLoading, messages.length]);

  // Load conversation messages & manage socket room
  useEffect(() => {
    if (!conversation) {
      setMessages([]);
      setIsSelectionMode(false);
      setSelectedMessageIds(new Set());
      setReplyingTo(null);
      setEditingMessage(null);
      return;
    }

    setIsLoading(true);
    socketService.joinConversation(conversation.id);
    socketService.markAsRead(conversation.id);

    setIsFavorite(conversation.isFavorite ?? false);

    const fetchMessages = async () => {
      try {
        const res = await api.get(`/conversations/${conversation.id}/messages`);
        setMessages(res.data || []);
        if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(() => {
          if (!targetMessageId && messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
          }
        }, 0);
      } catch (e) {
        console.error('Failed to load messages:', e);
      } finally {
        setIsLoading(false);
        if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = setTimeout(() => {
          if (!targetMessageId && messagesContainerRef.current) {
            messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
          }
        }, 50);
      }
    };

    fetchMessages();

    return () => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      socketService.leaveConversation(conversation.id);
    };
  }, [conversation?.id, conversation?.isFavorite]);

  // Instant scroll on new messages / typing
  useEffect(() => {
    if (messagesContainerRef.current && !isSearchActive && !isSelectionMode) {
      messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
    }
  }, [messages.length, isOtherTyping]);

  // Real-time socket event listeners
  useEffect(() => {
    if (!conversation) return;

    // 1. Incoming new message
    const handleIncoming = (msg: Message) => {
      if (msg.conversationId === conversation.id) {
        setMessages((prev) => {
          const exists = prev.find(
            (m) => m.id === msg.id || (m.clientMessageId && m.clientMessageId === msg.clientMessageId)
          );
          if (exists) {
            return prev.map((m) =>
              m.id === msg.id || m.clientMessageId === msg.clientMessageId ? msg : m
            );
          }
          return [...prev, msg];
        });

        // If message is from the other user, emit delivered and read receipts immediately
        if (msg.senderId !== user?.id) {
          socketService.markAsDelivered(msg.id, conversation.id);
          socketService.markAsRead(conversation.id);
        }
      }
    };

    // 2. Real-time read receipt
    const handleConversationRead = (data: { conversationId: string; readerId: string; readAt: string }) => {
      if (data.conversationId === conversation.id) {
        if (data.readerId !== user?.id) {
          setMessages((prev) =>
            prev.map((m) => (m.senderId === user?.id ? { ...m, status: 'READ', readAt: data.readAt } : m))
          );
        }
      }
    };

    // 3. Real-time delivery status
    const handleStatus = (data: { messageId: string; status: 'DELIVERED' | 'READ'; conversationId?: string }) => {
      if (!data.conversationId || data.conversationId === conversation.id) {
        setMessages((prev) =>
          prev.map((m) => (m.id === data.messageId ? { ...m, status: data.status } : m))
        );
      }
    };

    // 4. Message edited
    const handleEdited = (msg: Message) => {
      if (msg.conversationId === conversation.id) {
        setMessages((prev) => prev.map((m) => (m.id === msg.id ? msg : m)));
      }
    };

    // 5. Message deleted for everyone
    const handleDeleted = (data: { messageId: string; conversationId: string }) => {
      if (data.conversationId === conversation.id) {
        setMessages((prev) => prev.filter((m) => m.id !== data.messageId));
      }
    };

    // 6. Typing status
    const handleTyping = (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (data.conversationId === conversation.id && data.userId !== user?.id) {
        setIsOtherTyping(data.isTyping);
        if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
        if (data.isTyping) {
          otherTypingTimeoutRef.current = setTimeout(() => {
            setIsOtherTyping(false);
          }, 3500);
        }
      }
    };

    // 7. Conversation Favorite status sync
    const handleFavoriteUpdate = (data: { conversationId: string; isFavorite: boolean }) => {
      if (data.conversationId === conversation.id) {
        setIsFavorite(data.isFavorite);
      }
    };

    // 8. Message Starred / Unstarred
    const handleMessageStarred = (data: { messageId: string; isStarred: boolean }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === data.messageId ? { ...m, isStarred: true } : m))
      );
    };

    const handleMessageUnstarred = (data: { messageId: string; isStarred: boolean }) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === data.messageId ? { ...m, isStarred: false } : m))
      );
    };

    socketService.on('conversation:message', handleIncoming);
    socketService.on('message:received', handleIncoming);
    socketService.on('conversation:read', handleConversationRead);
    socketService.on('message:status', handleStatus);
    socketService.on('message:edited', handleEdited);
    socketService.on('message:deleted', handleDeleted);
    socketService.on('typing:update', handleTyping);
    socketService.on('conversation:favorite', handleFavoriteUpdate);
    socketService.on('message:starred', handleMessageStarred);
    socketService.on('message:unstarred', handleMessageUnstarred);

    return () => {
      if (otherTypingTimeoutRef.current) clearTimeout(otherTypingTimeoutRef.current);
      socketService.off('conversation:message', handleIncoming);
      socketService.off('message:received', handleIncoming);
      socketService.off('conversation:read', handleConversationRead);
      socketService.off('message:status', handleStatus);
      socketService.off('message:edited', handleEdited);
      socketService.off('message:deleted', handleDeleted);
      socketService.off('typing:update', handleTyping);
      socketService.off('conversation:favorite', handleFavoriteUpdate);
      socketService.off('message:starred', handleMessageStarred);
      socketService.off('message:unstarred', handleMessageUnstarred);
    };
  }, [conversation?.id, user?.id]);

  // In-chat search filter (memoized)
  const searchMatches = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return messages.filter((m) => m.content?.toLowerCase().includes(q));
  }, [messages, searchQuery]);

  useEffect(() => {
    if (searchMatches.length > 0 && currentMatchIndex in searchMatches) {
      const target = searchMatches[currentMatchIndex];
      const el = document.getElementById(`msg-${target.id || target.clientMessageId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [currentMatchIndex, searchMatches]);

  // Delete handlers (memoized)
  const handleDeleteForMe = useCallback((messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
  }, []);

  const handleDeleteForEveryone = useCallback(async (messageId: string) => {
    if (!conversation) return;
    try {
      await api.delete(`/conversations/${conversation.id}/messages/${messageId}`);
      setMessages((prev) => prev.filter((m) => m.id !== messageId));
    } catch (e) {
      alert('Gagal menghapus pesan untuk semua orang');
    }
  }, [conversation?.id]);

  // Star / Favorite conversation toggle handler
  const handleToggleFavorite = useCallback(async () => {
    if (!conversation) return;
    try {
      const res = await api.patch(`/conversations/${conversation.id}/favorite`);
      const newFav = res.data?.isFavorite ?? !isFavorite;
      setIsFavorite(newFav);
      onToggleFavoriteConversation?.(conversation.id, newFav);
    } catch (e) {
      console.error('Failed to toggle favorite:', e);
    }
  }, [conversation?.id, isFavorite, onToggleFavoriteConversation]);

  // Star / Unstar single message toggle handler
  const handleToggleStar = useCallback(async (msg: Message) => {
    try {
      if (msg.isStarred) {
        await api.delete(`/messages/${msg.id}/star`);
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, isStarred: false } : m))
        );
      } else {
        await api.post(`/messages/${msg.id}/star`);
        setMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, isStarred: true } : m))
        );
      }
    } catch (e) {
      console.error('Failed to toggle star message:', e);
    }
  }, []);

  // Clear conversation history handler
  const handleClearHistory = useCallback(async () => {
    if (!conversation) return;
    setIsClearing(true);
    try {
      await api.post(`/conversations/${conversation.id}/clear`);
      setMessages([]);
      setShowClearConfirm(false);
    } catch (e) {
      alert('Gagal membersihkan riwayat obrolan');
    } finally {
      setIsClearing(false);
    }
  }, [conversation?.id]);

  // Multi-selection handlers
  const handleToggleSelectMessage = useCallback((messageId: string) => {
    setSelectedMessageIds((prev) => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedMessageIds.size === messages.length) {
      setSelectedMessageIds(new Set());
    } else {
      setSelectedMessageIds(new Set(messages.map((m) => m.id).filter(Boolean)));
    }
  }, [selectedMessageIds.size, messages]);

  const handleDeleteSelectedMessages = useCallback(async () => {
    if (selectedMessageIds.size === 0) return;
    const ids = Array.from(selectedMessageIds);
    for (const id of ids) {
      try {
        await api.delete(`/messages/${id}/me`);
      } catch (e) {
        // ignore
      }
    }
    setMessages((prev) => prev.filter((m) => !selectedMessageIds.has(m.id)));
    setSelectedMessageIds(new Set());
    setIsSelectionMode(false);
  }, [selectedMessageIds]);

  // Message sending handlers
  const handleSendMessage = useCallback(async (payload: { content: string; file?: File | null }) => {
    if (!conversation) return;
    setIsSending(true);

    const replyTarget = replyingTo;
    setReplyingTo(null);

    try {
      let mediaUrl: string | undefined;
      let mediaType: string | undefined;
      let mediaObjectKey: string | undefined;
      let fileSize: number | undefined;
      let fileName: string | undefined;

      // 1. Upload attachment if present
      if (payload.file) {
        const formData = new FormData();
        formData.append('file', payload.file);
        const uploadRes = await api.post(`/conversations/${conversation.id}/attachment`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        mediaUrl = uploadRes.data.mediaUrl;
        mediaType = uploadRes.data.mediaType;
        mediaObjectKey = uploadRes.data.mediaObjectKey;
        fileSize = uploadRes.data.fileSize;
        fileName = uploadRes.data.fileName;
      }

      // 2. Send message payload
      const clientMessageId = crypto.randomUUID();
      const body: any = {
        clientMessageId,
        content: payload.content || '',
        mediaUrl,
        mediaType,
        mediaObjectKey,
        fileSize,
        fileName,
        replyToMessageId: replyTarget?.id,
      };

      const res = await api.post(`/conversations/${conversation.id}/messages`, body);
      setMessages((prev) => {
        const exists = prev.find((m) => m.id === res.data.id || m.clientMessageId === clientMessageId);
        if (exists) return prev;
        return [...prev, res.data];
      });
    } catch (err) {
      console.error('Failed to send message:', err);
      alert('Gagal mengirim pesan');
    } finally {
      setIsSending(false);
    }
  }, [conversation?.id, replyingTo]);

  const handleSaveEdit = useCallback(async (messageId: string, newContent: string) => {
    if (!conversation || !newContent.trim()) return;
    setIsSending(true);
    try {
      const res = await api.patch(`/conversations/${conversation.id}/messages/${messageId}`, { content: newContent.trim() });
      const updatedMsg = res.data;
      socketService.editMessage(conversation.id, messageId, newContent.trim());
      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? { ...m, content: newContent.trim(), isEdited: true, editedAt: updatedMsg?.editedAt || new Date().toISOString() }
            : m
        )
      );
      setEditingMessage(null);
    } catch (e: any) {
      alert(e?.response?.data?.message || 'Gagal mengedit pesan');
    } finally {
      setIsSending(false);
    }
  }, [conversation?.id]);

  const handleSendVoiceNote = useCallback(async (file: File, durationSeconds: number) => {
    if (!conversation) return;
    setIsSending(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const uploadRes = await api.post(`/conversations/${conversation.id}/attachment`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const clientMessageId = crypto.randomUUID();
      const m = Math.floor(durationSeconds / 60);
      const s = Math.floor(durationSeconds % 60);
      const durationFormatted = `${m}:${s < 10 ? '0' : ''}${s}`;

      const payload = {
        clientMessageId,
        content: durationFormatted,
        mediaUrl: uploadRes.data.mediaUrl,
        mediaType: 'AUDIO',
        mediaObjectKey: uploadRes.data.mediaObjectKey,
        fileSize: uploadRes.data.fileSize,
        fileName: uploadRes.data.fileName,
      };

      const res = await api.post(`/conversations/${conversation.id}/messages`, payload);
      setMessages((prev) => {
        const exists = prev.some(
          (m) => m.id === res.data.id || (clientMessageId && m.clientMessageId === clientMessageId)
        );
        if (exists) {
          return prev.map((m) =>
            m.id === res.data.id || (clientMessageId && m.clientMessageId === clientMessageId)
              ? res.data
              : m
          );
        }
        return [...prev, res.data];
      });
    } catch (err) {
      console.error('Failed to send voice note:', err);
      alert('Gagal mengirim pesan suara');
    } finally {
      setIsSending(false);
    }
  }, [conversation?.id]);

  const handleReplyMessage = useCallback((m: Message) => {
    setEditingMessage(null);
    setReplyingTo(m);
  }, []);

  const handleEditMessage = useCallback((m: Message) => {
    setReplyingTo(null);
    setEditingMessage(m);
  }, []);

  const handleScrollToReply = useCallback((replyId: string) => {
    const el = document.getElementById(`msg-${replyId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedMessageId(replyId);
      if (highlightTimeoutRef.current) clearTimeout(highlightTimeoutRef.current);
      highlightTimeoutRef.current = setTimeout(() => {
        setHighlightedMessageId(null);
      }, 2000);
    }
  }, []);

  // Empty placeholder when no conversation is selected
  if (!conversation) {
    return (
      <div
        style={{
          flex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-chat)',
          color: 'var(--text-muted)',
          textAlign: 'center',
          padding: '24px',
        }}
      >
        <div
          style={{
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            backgroundColor: 'var(--bg-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <MessageSquare size={36} color="var(--primary)" />
        </div>
        <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          MiniChat Web
        </h2>
        <p style={{ fontSize: '13px', maxWidth: '340px', lineHeight: '1.5' }}>
          Kirim dan terima pesan dengan aman dan cepat. Pilih kontak di sebelah kiri untuk memulai obrolan.
        </p>
      </div>
    );
  }

  const other = conversation.otherUser;

  return (
    <div
      style={{
        flex: 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--bg-chat)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 1. WhatsApp Chat Room Header Bar */}
      <ChatHeader
        other={other}
        isOtherTyping={isOtherTyping}
        isContactInfoOpen={isContactInfoOpen}
        onToggleContactInfo={() => onToggleContactInfo?.()}
        isSearchActive={isSearchActive}
        onToggleSearch={() => {
          setIsSearchActive(!isSearchActive);
          if (isSearchActive) setSearchQuery('');
        }}
        searchQuery={searchQuery}
        onSearchChange={(q) => {
          setSearchQuery(q);
          setCurrentMatchIndex(0);
        }}
        searchMatchesCount={searchMatches.length}
        currentMatchIndex={currentMatchIndex}
        onPrevMatch={() =>
          setCurrentMatchIndex((prev) => (prev > 0 ? prev - 1 : searchMatches.length - 1))
        }
        onNextMatch={() =>
          setCurrentMatchIndex((prev) => (prev < searchMatches.length - 1 ? prev + 1 : 0))
        }
        onStartSelectionMode={() => {
          setIsSelectionMode(true);
          setSelectedMessageIds(new Set());
        }}
        isFavorite={isFavorite}
        onToggleFavorite={handleToggleFavorite}
        onOpenClearConfirm={() => setShowClearConfirm(true)}
        onCloseChat={onCloseChat}
      />

      {/* 2. Multi-Selection Action Top Bar */}
      {isSelectionMode && (
        <SelectionActionBar
          selectedCount={selectedMessageIds.size}
          totalCount={messages.length}
          onSelectAll={handleSelectAll}
          onDeleteSelected={handleDeleteSelectedMessages}
          onCancelSelection={() => {
            setIsSelectionMode(false);
            setSelectedMessageIds(new Set());
          }}
        />
      )}

      {/* 3. Messages List Area */}
      <MessageList
        messages={messages}
        currentUserId={user?.id}
        otherUsername={other.displayName || other.username}
        isLoading={isLoading}
        isOtherTyping={isOtherTyping}
        isSelectionMode={isSelectionMode}
        selectedMessageIds={selectedMessageIds}
        highlightedMessageId={highlightedMessageId}
        onToggleSelectMessage={handleToggleSelectMessage}
        onReplyMessage={handleReplyMessage}
        onToggleStar={handleToggleStar}
        onScrollToReply={handleScrollToReply}
        onDeleteForMe={handleDeleteForMe}
        onDeleteForEveryone={handleDeleteForEveryone}
        onEditMessage={handleEditMessage}
        containerRef={messagesContainerRef}
        messagesEndRef={messagesEndRef}
      />

      {/* 4. Composer Input Area */}
      <MessageComposer
        conversationId={conversation.id}
        otherUsername={other.displayName || other.username}
        currentUserId={user?.id}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
        editingMessage={editingMessage}
        onCancelEdit={() => setEditingMessage(null)}
        onSaveEdit={handleSaveEdit}
        onSendMessage={handleSendMessage}
        onSendVoiceNote={handleSendVoiceNote}
        isSending={isSending}
      />

      {/* 5. Clear History Confirmation Dialog Modal */}
      <ClearHistoryModal
        isOpen={showClearConfirm}
        isClearing={isClearing}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={handleClearHistory}
      />
    </div>
  );
};
