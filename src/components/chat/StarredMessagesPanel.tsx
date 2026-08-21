import React, { useState, useMemo } from 'react';
import {
  Star,
  Search,
  X,
  FileText,
  Mic,
  ArrowLeft,
} from 'lucide-react';
import type { StarredMessageItem } from '../../types';

interface Props {
  starredMessages: StarredMessageItem[];
  width?: number;
  onUnstarMessage: (messageId: string) => void;
  onSelectMessage: (item: StarredMessageItem) => void;
  onBackToChats?: () => void;
}

export const StarredMessagesPanel: React.FC<Props> = ({
  starredMessages,
  width,
  onUnstarMessage,
  onSelectMessage,
  onBackToChats,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    if (!searchQuery.trim()) return starredMessages;
    const q = searchQuery.toLowerCase();
    return starredMessages.filter((item) => {
      const contentMatch = item.content?.toLowerCase().includes(q);
      const senderMatch = item.senderName?.toLowerCase().includes(q);
      const otherMatch = item.otherUserName?.toLowerCase().includes(q);
      const fileMatch = item.fileName?.toLowerCase().includes(q);
      return contentMatch || senderMatch || otherMatch || fileMatch;
    });
  }, [starredMessages, searchQuery]);

  const formatMessageTime = (isoString: string) => {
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
        overflow: 'hidden',
        flexShrink: 0,
      }}
    >
      {/* Header - Symmetrical & Clean Single-Line (Exact 64px for horizontal line alignment with ChatHeader) */}
      <div
        style={{
          height: '64px',
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid var(--border)',
          boxSizing: 'border-box',
          flexShrink: 0,
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
          {onBackToChats && (
            <button
              onClick={onBackToChats}
              title="Kembali ke Obrolan"
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
                backgroundColor: 'transparent',
                border: 'none',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'background-color 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <Star size={18} fill="#F59E0B" color="#F59E0B" style={{ flexShrink: 0 }} />
            <h1
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                margin: 0,
                padding: 0,
              }}
            >
              Pesan Berbintang
            </h1>
          </div>
        </div>

        <span
          style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#F59E0B',
            backgroundColor: 'rgba(245, 158, 11, 0.15)',
            padding: '3px 10px',
            borderRadius: '999px',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {starredMessages.length} pesan
        </span>
      </div>

      {/* Search Filter Box */}
      <div style={{ padding: '12px 14px 8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            backgroundColor: 'var(--bg-input)',
            borderRadius: '10px',
            padding: '0 12px',
            border: '1px solid var(--border-subtle)',
            height: '36px',
          }}
        >
          <Search size={15} color="var(--text-muted)" style={{ marginRight: '8px', flexShrink: 0 }} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pesan berbintang..."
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

      {/* Content List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 12px 12px' }}>
        {filtered.length === 0 ? (
          <div
            style={{
              padding: '48px 16px',
              textAlign: 'center',
              color: 'var(--text-muted)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                width: '50px',
                height: '50px',
                borderRadius: '50%',
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '14px',
              }}
            >
              <Star size={24} color="#F59E0B" />
            </div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px' }}>
              Belum Ada Pesan Berbintang
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '240px', lineHeight: 1.4 }}>
              Beri bintang pada pesan penting di ruang obrolan untuk menyimpannya di sini.
            </div>
          </div>
        ) : (
          filtered.map((item) => {
            const isImage = item.mediaType === 'IMAGE' && item.mediaUrl;
            const isAudio = item.mediaType === 'VOICE_NOTE' || item.mediaType === 'AUDIO';
            const isDoc = item.mediaType === 'FILE' || (item.fileName && !isImage && !isAudio);

            return (
              <div
                key={item.messageId}
                onClick={() => onSelectMessage(item)}
                style={{
                  padding: '12px 14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border)',
                  marginBottom: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  boxShadow: 'var(--shadow-sm)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-hover)';
                  e.currentTarget.style.borderColor = 'var(--primary)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--bg-card)';
                  e.currentTarget.style.borderColor = 'var(--border)';
                }}
              >
                {/* Header: Sender & Chat target + Time + Unstar button */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0, flex: 1 }}>
                    <span
                      style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.senderName || 'Pesan'}
                    </span>
                    {item.otherUserName && (
                      <span
                        style={{
                          fontSize: '11px',
                          color: 'var(--text-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        • {item.otherUserName}
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {formatMessageTime(item.createdAt)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUnstarMessage(item.messageId);
                      }}
                      title="Hapus Bintang"
                      style={{
                        color: '#F59E0B',
                        padding: '4px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(245, 158, 11, 0.15)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <Star size={14} fill="#F59E0B" color="#F59E0B" />
                    </button>
                  </div>
                </div>

                {/* Content Preview */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  {isImage && (
                    <img
                      src={item.mediaUrl!}
                      alt="Thumbnail"
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '8px',
                        objectFit: 'cover',
                        flexShrink: 0,
                        border: '1px solid var(--border)',
                      }}
                    />
                  )}

                  {isDoc && (
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-input)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--primary)',
                      }}
                    >
                      <FileText size={18} />
                    </div>
                  )}

                  {isAudio && (
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-input)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        color: 'var(--primary)',
                      }}
                    >
                      <Mic size={18} />
                    </div>
                  )}

                  <div style={{ flex: 1, minWidth: 0 }}>
                    {item.content && (
                      <div
                        style={{
                          fontSize: '13px',
                          color: 'var(--text-secondary)',
                          lineHeight: 1.35,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                        }}
                      >
                        {item.content}
                      </div>
                    )}
                    {item.fileName && !item.content && (
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 600,
                          color: 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.fileName}
                      </div>
                    )}
                    {isAudio && !item.content && (
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        Pesan Suara
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
