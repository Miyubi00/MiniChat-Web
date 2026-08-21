import React from 'react';
import { Lock, Loader2 } from 'lucide-react';
import type { Message } from '../../types';
import { MessageBubble } from './MessageBubble';

interface Props {
  messages: Message[];
  currentUserId?: string;
  otherUsername: string;
  isLoading: boolean;
  isOtherTyping: boolean;
  isSelectionMode: boolean;
  selectedMessageIds: Set<string>;
  highlightedMessageId?: string | null;
  onToggleSelectMessage: (id: string) => void;
  onReplyMessage: (msg: Message) => void;
  onToggleStar?: (msg: Message) => void;
  onScrollToReply: (replyId: string) => void;
  onDeleteForMe: (id: string) => void;
  onDeleteForEveryone: (id: string) => void;
  onEditMessage?: (msg: Message) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}

export const MessageList: React.FC<Props> = ({
  messages,
  currentUserId,
  otherUsername,
  isLoading,
  isOtherTyping,
  isSelectionMode,
  selectedMessageIds,
  highlightedMessageId,
  onToggleSelectMessage,
  onReplyMessage,
  onToggleStar,
  onScrollToReply,
  onDeleteForMe,
  onDeleteForEveryone,
  onEditMessage,
  containerRef,
  messagesEndRef,
}) => {
  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px 20px',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* WhatsApp End-to-End Encryption Notice Badge */}
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '16px', flexShrink: 0 }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '5px 12px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            fontSize: '11px',
            color: 'var(--text-muted)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <Lock size={12} color="var(--primary)" />
          <span>Pesan terenkripsi secara end-to-end</span>
        </div>
      </div>

      {/* Messages Loading or List */}
      {isLoading ? (
        <div style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <Loader2
            className="animate-spin"
            size={28}
            style={{ margin: '0 auto 8px', color: 'var(--primary)' }}
          />
          <span style={{ fontSize: '13px' }}>Memuat pesan...</span>
        </div>
      ) : messages.length > 0 ? (
        messages.map((msg) => (
          <MessageBubble
            key={msg.id || msg.clientMessageId}
            message={msg}
            isMe={msg.senderId === currentUserId}
            isSelectionMode={isSelectionMode}
            isSelected={selectedMessageIds.has(msg.id)}
            isHighlighted={Boolean(highlightedMessageId && (highlightedMessageId === msg.id || highlightedMessageId === msg.clientMessageId))}
            onToggleSelect={onToggleSelectMessage}
            onReply={onReplyMessage}
            onToggleStar={onToggleStar}
            onScrollToReply={onScrollToReply}
            onDeleteForMe={onDeleteForMe}
            onDeleteForEveryone={onDeleteForEveryone}
            onEdit={onEditMessage}
          />
        ))
      ) : (
        <div style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
          Kirim pesan pertama untuk memulai obrolan dengan @{otherUsername}
        </div>
      )}

      {/* Animated Typing Bubble (Moving dots only without text) */}
      {isOtherTyping && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            padding: '10px 14px',
            backgroundColor: 'var(--bg-bubble-them)',
            borderRadius: '16px 16px 16px 4px',
            boxShadow: 'var(--shadow-sm)',
            width: 'fit-content',
            marginBottom: '6px',
            flexShrink: 0,
          }}
        >
          <span
            className="animate-bounce"
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              animationDelay: '0ms',
            }}
          />
          <span
            className="animate-bounce"
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              animationDelay: '160ms',
            }}
          />
          <span
            className="animate-bounce"
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              animationDelay: '320ms',
            }}
          />
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};
