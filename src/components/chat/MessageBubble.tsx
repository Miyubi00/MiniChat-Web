import React, { useState, useRef, useEffect } from 'react';
import {
  Check,
  CheckCheck,
  Play,
  Pause,
  FileText,
  Download,
  CornerDownRight,
  Copy,
  Trash2,
  Mic,
  ChevronDown,
  Star,
  Pencil,
} from 'lucide-react';
import type { Message } from '../../types';

interface Props {
  message: Message;
  isMe: boolean;
  isSelectionMode?: boolean;
  isSelected?: boolean;
  isHighlighted?: boolean;
  onToggleSelect?: (messageId: string) => void;
  onReply?: (message: Message) => void;
  onToggleStar?: (message: Message) => void;
  onImageClick?: (url: string) => void;
  onScrollToReply?: (replyId: string) => void;
  onDeleteForMe?: (messageId: string) => void;
  onDeleteForEveryone?: (messageId: string) => void;
  onEdit?: (message: Message) => void;
}

const MessageBubbleComponent: React.FC<Props> = ({
  message,
  isMe,
  isSelectionMode = false,
  isSelected = false,
  isHighlighted = false,
  onToggleSelect,
  onReply,
  onToggleStar,
  onImageClick,
  onScrollToReply,
  onDeleteForMe,
  onDeleteForEveryone,
  onEdit,
}) => {
  const isVoiceNote = message.mediaType === 'AUDIO' || message.mediaType === 'VOICE_NOTE';
  const isTextMessage = !isVoiceNote && !message.fileName && !message.mediaUrl && (message.mediaType === 'TEXT' || !message.mediaType);
  const messageAgeMs = Date.now() - new Date(message.createdAt).getTime();
  const isEditable = isMe && messageAgeMs <= 10 * 60 * 1000 && isTextMessage && Boolean(message.content?.trim());
  const initialDuration = isVoiceNote && message.content && message.content.includes(':') ? message.content : '0:00';

  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioCurrentTime, setAudioCurrentTime] = useState('0:00');
  const [audioDuration, setAudioDuration] = useState(initialDuration);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Hover and WhatsApp Web dropdown menu state
  const [isHovered, setIsHovered] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [menuPlacement, setMenuPlacement] = useState<'top' | 'bottom'>('top');
  const [isExpanded, setIsExpanded] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const bubbleRef = useRef<HTMLDivElement | null>(null);

  const MAX_TEXT_LENGTH = 600;

  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return '';
    }
  };

  const formatAudioSeconds = (seconds: number) => {
    if (!seconds || isNaN(seconds) || seconds < 0 || !isFinite(seconds)) return '0:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleToggleAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handleAudioLoadedMetadata = () => {
    if (audioRef.current && isFinite(audioRef.current.duration) && audioRef.current.duration > 0) {
      setAudioDuration(formatAudioSeconds(audioRef.current.duration));
    }
  };

  const handleAudioTimeUpdate = () => {
    if (!audioRef.current) return;
    const current = audioRef.current.currentTime;
    const duration = audioRef.current.duration || 1;
    setAudioProgress((current / duration) * 100);
    setAudioCurrentTime(formatAudioSeconds(current));
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
    setAudioProgress(0);
    setAudioCurrentTime('0:00');
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showMenu]);

  const handleCopyText = () => {
    if (message.content && !isVoiceNote) {
      navigator.clipboard.writeText(message.content);
    }
    setShowMenu(false);
  };

  // Only render text container if it is not a voice note duration string
  const hasText = Boolean(message.content && message.content.trim().length > 0 && !isVoiceNote);

  return (
    <div
      id={`msg-${message.id || message.clientMessageId}`}
      style={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: isMe ? 'flex-end' : 'flex-start',
        gap: '10px',
        marginBottom: '10px',
        width: '100%',
        cursor: isSelectionMode ? 'pointer' : 'default',
      }}
      onClick={() => {
        if (isSelectionMode && message.id) {
          onToggleSelect?.(message.id);
        }
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Checkbox in selection mode (for receiver message) */}
      {isSelectionMode && !isMe && (
        <div
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '4px',
            border: isSelected ? 'none' : '2px solid var(--border-strong)',
            backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          {isSelected && <Check size={14} strokeWidth={3} />}
        </div>
      )}

      {/* Main Bubble Container */}
      <div
        ref={bubbleRef}
        className={isHighlighted ? 'message-bubble-highlighted' : ''}
        style={{
          position: 'relative',
          maxWidth: '68%',
          minWidth: '120px',
          padding: '8px 12px',
          borderRadius: isMe ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
          backgroundColor: isMe ? 'var(--bg-bubble-me)' : 'var(--bg-bubble-them)',
          color: isMe ? 'var(--text-bubble-me)' : 'var(--text-bubble-them)',
          border: isMe ? 'none' : '1px solid var(--border-subtle)',
          boxShadow: isMe ? 'var(--shadow-sm)' : '0 1px 2px rgba(0, 0, 0, 0.08)',
          wordBreak: 'break-word',
          opacity: isSelectionMode && !isSelected ? 0.75 : 1,
          transition: 'background-color 0.2s ease, box-shadow 0.2s ease',
        }}
      >
        {/* WhatsApp Web Hover Chevron Button (Only when not in selection mode) */}
        {!isSelectionMode && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (!showMenu && bubbleRef.current) {
                const rect = bubbleRef.current.getBoundingClientRect();
                if (rect.top < 240) {
                  setMenuPlacement('bottom');
                } else {
                  setMenuPlacement('top');
                }
              }
              setShowMenu(!showMenu);
            }}
            title="Menu Pesan"
            style={{
              position: 'absolute',
              top: '4px',
              right: '4px',
              width: '22px',
              height: '22px',
              borderRadius: '50%',
              backgroundColor: isMe ? 'rgba(0, 0, 0, 0.28)' : 'var(--bg-card)',
              color: isMe ? '#FFFFFF' : 'var(--text-secondary)',
              border: isMe ? 'none' : '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 10,
              boxShadow: 'var(--shadow-sm)',
              cursor: 'pointer',
              opacity: isHovered || showMenu ? 1 : 0,
              pointerEvents: isHovered || showMenu ? 'auto' : 'none',
              transition: 'opacity 0.15s ease',
            }}
          >
            <ChevronDown size={14} />
          </button>
        )}

        {/* Reply Quote Header */}
        {message.replyTo && (
          <div
            onClick={() => onScrollToReply?.(message.replyTo!.id)}
            style={{
              padding: '6px 10px',
              borderRadius: '6px',
              backgroundColor: isMe ? 'rgba(0, 0, 0, 0.18)' : 'var(--bg-input)',
              borderLeft: isMe ? '3px solid #FFFFFF' : '3px solid var(--primary)',
              marginBottom: '6px',
              cursor: 'pointer',
              fontSize: '12px',
            }}
          >
            <div style={{ fontWeight: 700, color: isMe ? '#FFFFFF' : 'var(--primary)', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CornerDownRight size={12} />
              <span>{message.replyTo.senderName || 'Pesan'}</span>
            </div>
            <div style={{ opacity: 0.85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {message.replyTo.content || (message.replyTo.mediaType === 'IMAGE' ? 'Foto' : (message.replyTo.mediaType === 'AUDIO' || message.replyTo.mediaType === 'VOICE_NOTE') ? 'Pesan suara' : 'Lampiran')}
            </div>
          </div>
        )}

        {/* Media: Image */}
        {message.mediaType === 'IMAGE' && message.mediaUrl && (
          <div style={{ marginBottom: hasText ? '6px' : '2px', borderRadius: '8px', overflow: 'hidden' }}>
            <img
              src={message.mediaUrl}
              alt="Foto"
              onClick={() => onImageClick?.(message.mediaUrl!)}
              style={{
                width: '100%',
                maxHeight: '320px',
                objectFit: 'cover',
                display: 'block',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            />
          </div>
        )}

        {/* Media: Voice Note (VN) */}
        {isVoiceNote && message.mediaUrl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '4px 2px',
              minWidth: '220px',
            }}
          >
            <audio
              ref={audioRef}
              src={message.mediaUrl}
              onLoadedMetadata={handleAudioLoadedMetadata}
              onTimeUpdate={handleAudioTimeUpdate}
              onEnded={handleAudioEnded}
              preload="metadata"
            />
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={handleToggleAudio}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: isMe ? 'rgba(255, 255, 255, 0.25)' : 'var(--primary)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: 'pointer',
              }}
            >
              {isPlaying ? <Pause size={18} /> : <Play size={18} style={{ marginLeft: '2px' }} />}
            </button>

            {/* Audio Track & Timers */}
            <div style={{ flex: 1 }}>
              <div
                style={{
                  width: '100%',
                  height: '4px',
                  backgroundColor: isMe ? 'rgba(255, 255, 255, 0.35)' : 'var(--border-strong)',
                  borderRadius: '99px',
                  overflow: 'hidden',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${audioProgress}%`,
                    backgroundColor: isMe ? '#FFFFFF' : 'var(--primary)',
                    transition: 'width 0.1s linear',
                  }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', marginTop: '4px', opacity: 0.85 }}>
                <span>{isPlaying ? audioCurrentTime : audioDuration}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px', fontSize: '10px' }}>
                  <Mic size={10} />
                  <span>Voice Note</span>
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Media: Document File */}
        {message.mediaType === 'FILE' && message.mediaUrl && (
          <a
            href={message.mediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            download={message.fileName || 'file'}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '8px 12px',
              backgroundColor: isMe ? 'rgba(0, 0, 0, 0.15)' : 'var(--bg-input)',
              borderRadius: '8px',
              textDecoration: 'none',
              color: 'inherit',
              marginBottom: hasText ? '6px' : '2px',
            }}
          >
            <FileText size={22} color={isMe ? '#FFFFFF' : 'var(--primary)'} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {message.fileName || 'Dokumen'}
              </div>
              {message.fileSize && (
                <div style={{ fontSize: '11px', opacity: 0.7 }}>
                  {message.fileSize > 1024 * 1024
                    ? `${(message.fileSize / (1024 * 1024)).toFixed(1)} MB`
                    : `${(message.fileSize / 1024).toFixed(1)} KB`}
                </div>
              )}
            </div>
            <Download size={16} />
          </a>
        )}

        {/* Text Message Content */}
        {hasText && (() => {
          const content = message.content || '';
          const isLongText = content.length > MAX_TEXT_LENGTH;
          const displayedText = isLongText && !isExpanded ? `${content.slice(0, MAX_TEXT_LENGTH)}...` : content;

          return (
            <div
              style={{
                fontSize: '14px',
                lineHeight: '20px',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                paddingRight: '6px',
              }}
            >
              <span>{displayedText}</span>
              {isLongText && !isExpanded && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(true);
                  }}
                  style={{
                    display: 'inline-block',
                    marginLeft: '6px',
                    color: isMe ? '#FFFFFF' : 'var(--primary)',
                    fontWeight: 700,
                    textDecoration: 'underline',
                    cursor: 'pointer',
                    fontSize: '13px',
                    opacity: isMe ? 0.95 : 1,
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                  }}
                >
                  Baca selengkapnya
                </button>
              )}
            </div>
          );
        })()}

        {/* Footer: Time & Realtime Delivery / Read Status */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: '4px',
            marginTop: '3px',
            fontSize: '11px',
            opacity: 0.75,
          }}
        >
          {message.isStarred && (
            <Star size={12} fill="#F59E0B" color="#F59E0B" style={{ marginRight: '1px' }} />
          )}
          {message.isEdited && <span style={{ fontStyle: 'italic', fontSize: '10px', marginRight: '2px' }}>diedit</span>}
          <span>{formatTime(message.createdAt)}</span>
          {isMe && (
            <span>
              {message.status === 'READ' ? (
                <CheckCheck size={15} color={isMe ? '#FFFFFF' : 'var(--primary)'} strokeWidth={2.5} />
              ) : message.status === 'DELIVERED' ? (
                <CheckCheck size={15} color={isMe ? 'rgba(255, 255, 255, 0.65)' : 'var(--text-muted)'} strokeWidth={2} />
              ) : (
                <Check size={15} color={isMe ? 'rgba(255, 255, 255, 0.65)' : 'var(--text-muted)'} strokeWidth={2} />
              )}
            </span>
          )}
        </div>

        {/* WhatsApp Web Floating Action Dropdown Menu (Smart Dynamic Placement) */}
        {showMenu && (
          <div
            ref={menuRef}
            style={{
              position: 'absolute',
              top: menuPlacement === 'bottom' ? 'calc(100% + 6px)' : undefined,
              bottom: menuPlacement === 'top' ? 'calc(100% + 6px)' : undefined,
              right: isMe ? '0px' : undefined,
              left: !isMe ? '0px' : undefined,
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-lg)',
              padding: '6px',
              zIndex: 100,
              width: '180px',
            }}
          >
            {/* Balas Pesan */}
            <button
              type="button"
              onClick={() => {
                onReply?.(message);
                setShowMenu(false);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-primary)',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <CornerDownRight size={16} color="var(--primary)" />
              <span>Balas Pesan</span>
            </button>

            {/* Beri Bintang / Hapus Bintang */}
            <button
              type="button"
              onClick={() => {
                onToggleStar?.(message);
                setShowMenu(false);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-primary)',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Star
                size={16}
                fill={message.isStarred ? '#F59E0B' : 'none'}
                color={message.isStarred ? '#F59E0B' : 'var(--text-secondary)'}
              />
              <span>{message.isStarred ? 'Hapus Bintang' : 'Beri Bintang'}</span>
            </button>

            {/* Salin Teks */}
            {hasText && (
              <button
                type="button"
                onClick={handleCopyText}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <Copy size={16} />
                <span>Salin Teks</span>
              </button>
            )}

            {/* Edit Pesan (Hanya pesan teks sendiri dalam 10 menit) */}
            {isEditable && (
              <button
                type="button"
                onClick={() => {
                  onEdit?.(message);
                  setShowMenu(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <Pencil size={15} color="var(--primary)" />
                <span>Edit Pesan</span>
              </button>
            )}

            {/* Hapus untuk Saya */}
            <button
              type="button"
              onClick={() => {
                onDeleteForMe?.(message.id);
                setShowMenu(false);
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 10px',
                borderRadius: '8px',
                fontSize: '13px',
                color: 'var(--text-secondary)',
                textAlign: 'left',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <Trash2 size={16} />
              <span>Hapus untuk Saya</span>
            </button>

            {/* Hapus untuk Semua Orang (Only for sender) */}
            {isMe && (
              <button
                type="button"
                onClick={() => {
                  onDeleteForEveryone?.(message.id);
                  setShowMenu(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  color: 'var(--danger)',
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
              >
                <Trash2 size={16} color="var(--danger)" />
                <span>Hapus untuk Semua</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Checkbox in selection mode (for sender message) */}
      {isSelectionMode && isMe && (
        <div
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '4px',
            border: isSelected ? 'none' : '2px solid var(--border-strong)',
            backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            flexShrink: 0,
          }}
        >
          {isSelected && <Check size={14} strokeWidth={3} />}
        </div>
      )}
    </div>
  );
};

const areMessagePropsEqual = (prev: Props, next: Props): boolean => {
  return (
    prev.message.id === next.message.id &&
    prev.message.content === next.message.content &&
    prev.message.status === next.message.status &&
    prev.message.isEdited === next.message.isEdited &&
    prev.message.isStarred === next.message.isStarred &&
    prev.message.mediaUrl === next.message.mediaUrl &&
    prev.isMe === next.isMe &&
    prev.isSelectionMode === next.isSelectionMode &&
    prev.isSelected === next.isSelected &&
    prev.isHighlighted === next.isHighlighted
  );
};

export const MessageBubble = React.memo(MessageBubbleComponent, areMessagePropsEqual);
