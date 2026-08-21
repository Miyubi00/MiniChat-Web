import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  User,
  Mail,
  Lock,
  CheckCircle,
  FileText,
  Mic,
  Download,
  ZoomIn,
} from 'lucide-react';
import type { UserSummary, Message } from '../../types';
import { api } from '../../services/api';

interface Props {
  user: UserSummary | null;
  conversationId?: string;
  onClose: () => void;
}

type MediaTab = 'ALL' | 'IMAGE' | 'DOCUMENT' | 'AUDIO';

export const ContactInfoPanel: React.FC<Props> = ({ user, conversationId, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeMediaTab, setActiveMediaTab] = useState<MediaTab>('ALL');
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<string | null>(null);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  // Close preview modals on Escape key press & prevent background scrolling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAvatarModalOpen) setIsAvatarModalOpen(false);
        if (selectedPreviewImage) setSelectedPreviewImage(null);
      }
    };

    if (isAvatarModalOpen || selectedPreviewImage) {
      window.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isAvatarModalOpen, selectedPreviewImage]);

  useEffect(() => {
    if (!conversationId) return;

    const fetchSharedMedia = async () => {
      try {
        const res = await api.get(`/conversations/${conversationId}/messages`);
        const allMsgs: Message[] = res.data || [];
        setMessages(allMsgs);
      } catch (e) {
        // Fallback gracefully
      }
    };

    fetchSharedMedia();
  }, [conversationId]);

  if (!user) return null;

  // Filter media types (memoized)
  const imageMessages = useMemo(
    () =>
      messages.filter(
        (m) => m.mediaType === 'IMAGE' || (m.mediaUrl && /\.(jpg|jpeg|png|webp|gif)$/i.test(m.mediaUrl))
      ),
    [messages]
  );

  const documentMessages = useMemo(
    () =>
      messages.filter(
        (m) =>
          Boolean(m.fileName) &&
          m.mediaType !== 'IMAGE' &&
          m.mediaType !== 'AUDIO' &&
          m.mediaType !== 'VOICE_NOTE'
      ),
    [messages]
  );

  const audioMessages = useMemo(
    () => messages.filter((m) => m.mediaType === 'AUDIO' || m.mediaType === 'VOICE_NOTE'),
    [messages]
  );

  const allMediaMessages = useMemo(
    () => [...imageMessages, ...documentMessages, ...audioMessages],
    [imageMessages, documentMessages, audioMessages]
  );

  const totalMediaCount = allMediaMessages.length;

  return (
    <div
      style={{
        width: '360px',
        minWidth: '320px',
        maxWidth: '420px',
        height: '100%',
        backgroundColor: 'var(--bg-sidebar)',
        borderLeft: '1px solid var(--border)',
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
        position: 'relative',
        zIndex: 20,
        boxSizing: 'border-box',
      }}
    >
      {/* Top Header - Exact 64px height for 100% Symmetrical Alignment */}
      <div
        style={{
          height: '64px',
          padding: '0 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '16px',
          borderBottom: '1px solid var(--border)',
          backgroundColor: 'var(--bg-card)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        <button
          onClick={onClose}
          title="Tutup Info Kontak"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
            backgroundColor: 'transparent',
            cursor: 'pointer',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
        >
          <X size={20} />
        </button>
        <div style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)' }}>
          Info Kontak
        </div>
      </div>

      {/* Main Profile Hero Section */}
      <div
        style={{
          padding: '24px 20px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Clickable Large Avatar with Popup Trigger */}
        <div
          onClick={() => {
            if (user.avatarUrl) setIsAvatarModalOpen(true);
          }}
          title={user.avatarUrl ? 'Klik untuk memperbesar foto profil' : 'Foto profil'}
          style={{
            position: 'relative',
            width: '120px',
            height: '120px',
            borderRadius: '50%',
            backgroundColor: 'var(--primary-container)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '44px',
            fontWeight: 800,
            overflow: 'hidden',
            boxShadow: 'var(--shadow-md)',
            marginBottom: '16px',
            border: '3px solid var(--border)',
            cursor: user.avatarUrl ? 'pointer' : 'default',
          }}
        >
          {user.avatarUrl ? (
            <>
              <img
                src={user.avatarUrl}
                alt={user.username}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0,
                  transition: 'opacity 0.2s ease',
                  color: '#FFFFFF',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                onMouseLeave={(e) => (e.currentTarget.style.opacity = '0')}
              >
                <ZoomIn size={28} />
              </div>
            </>
          ) : (
            (user.displayName || user.username)[0].toUpperCase()
          )}
        </div>

        {/* Display Name & Username */}
        <div
          style={{
            fontSize: '18px',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '4px',
            wordBreak: 'break-word',
          }}
        >
          {user.displayName || user.username}
        </div>
        <div
          style={{
            fontSize: '13px',
            color: 'var(--primary)',
            fontWeight: 600,
            marginBottom: '4px',
          }}
        >
          @{user.username}
        </div>
      </div>

      {/* Shared Media, Links & Docs Section with Item Counts */}
      <div
        style={{
          padding: '16px 20px',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          marginTop: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '12px',
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
            Media, Dokumen & Audio
          </div>
          <span
            style={{
              fontSize: '12px',
              fontWeight: 700,
              color: 'var(--primary)',
              backgroundColor: 'var(--primary-container)',
              padding: '2px 8px',
              borderRadius: '99px',
            }}
          >
            {totalMediaCount}
          </span>
        </div>

        {/* Media Filter Tabs */}
        <div style={{ display: 'flex', gap: '6px', marginBottom: '14px', overflowX: 'auto', paddingBottom: '4px' }}>
          <button
            onClick={() => setActiveMediaTab('ALL')}
            style={{
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: activeMediaTab === 'ALL' ? 'var(--primary)' : 'var(--bg-input)',
              color: activeMediaTab === 'ALL' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Semua ({totalMediaCount})
          </button>
          <button
            onClick={() => setActiveMediaTab('IMAGE')}
            style={{
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: activeMediaTab === 'IMAGE' ? 'var(--primary)' : 'var(--bg-input)',
              color: activeMediaTab === 'IMAGE' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Foto ({imageMessages.length})
          </button>
          <button
            onClick={() => setActiveMediaTab('DOCUMENT')}
            style={{
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: activeMediaTab === 'DOCUMENT' ? 'var(--primary)' : 'var(--bg-input)',
              color: activeMediaTab === 'DOCUMENT' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Dokumen ({documentMessages.length})
          </button>
          <button
            onClick={() => setActiveMediaTab('AUDIO')}
            style={{
              padding: '4px 10px',
              borderRadius: '16px',
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: activeMediaTab === 'AUDIO' ? 'var(--primary)' : 'var(--bg-input)',
              color: activeMediaTab === 'AUDIO' ? '#FFFFFF' : 'var(--text-secondary)',
              border: 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Audio ({audioMessages.length})
          </button>
        </div>

        {/* Media Content Display */}
        {totalMediaCount === 0 ? (
          <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '12px' }}>
            Belum ada media bersama yang dikirim
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* Photos 3-Column Grid */}
            {(activeMediaTab === 'ALL' || activeMediaTab === 'IMAGE') && imageMessages.length > 0 && (
              <div>
                {activeMediaTab === 'ALL' && (
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Foto ({imageMessages.length})
                  </div>
                )}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {imageMessages.slice(0, activeMediaTab === 'ALL' ? 6 : 100).map((msg) => (
                    <div
                      key={msg.id}
                      onClick={() => msg.mediaUrl && setSelectedPreviewImage(msg.mediaUrl)}
                      style={{
                        aspectRatio: '1/1',
                        borderRadius: '8px',
                        overflow: 'hidden',
                        backgroundColor: 'var(--bg-input)',
                        cursor: 'pointer',
                        position: 'relative',
                        border: '1px solid var(--border)',
                      }}
                    >
                      <img
                        src={msg.mediaUrl || ''}
                        alt="Shared"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Documents List */}
            {(activeMediaTab === 'ALL' || activeMediaTab === 'DOCUMENT') && documentMessages.length > 0 && (
              <div style={{ marginTop: activeMediaTab === 'ALL' ? '8px' : '0' }}>
                {activeMediaTab === 'ALL' && (
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Dokumen ({documentMessages.length})
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {documentMessages.slice(0, activeMediaTab === 'ALL' ? 3 : 100).map((msg) => (
                    <a
                      key={msg.id}
                      href={msg.mediaUrl || '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={msg.fileName || 'document'}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        backgroundColor: 'var(--bg-input)',
                        borderRadius: '8px',
                        textDecoration: 'none',
                        color: 'inherit',
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--primary-container)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <FileText size={16} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: 'var(--text-primary)',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {msg.fileName || 'Dokumen'}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          {msg.fileSize ? `${(msg.fileSize / 1024).toFixed(1)} KB` : 'Dokumen'}
                        </div>
                      </div>
                      <Download size={14} color="var(--text-muted)" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Audio / Voice Note List */}
            {(activeMediaTab === 'ALL' || activeMediaTab === 'AUDIO') && audioMessages.length > 0 && (
              <div style={{ marginTop: activeMediaTab === 'ALL' ? '8px' : '0' }}>
                {activeMediaTab === 'ALL' && (
                  <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px' }}>
                    Pesan Suara & Audio ({audioMessages.length})
                  </div>
                )}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {audioMessages.slice(0, activeMediaTab === 'ALL' ? 3 : 100).map((msg) => (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        padding: '8px 10px',
                        backgroundColor: 'var(--bg-input)',
                        borderRadius: '8px',
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--primary-container)',
                          color: 'var(--primary)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Mic size={16} />
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)' }}>
                          Pesan Suara ({msg.content || '0:00'})
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          {new Date(msg.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* About & Account Details Section */}
      <div
        style={{
          padding: '18px 20px',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          marginTop: '10px',
        }}
      >
        <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
          Tentang & Detail Akun
        </div>

        {/* Username Row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '8px 0' }}>
          <User size={18} color="var(--primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Nama Pengguna</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>@{user.username}</div>
          </div>
        </div>

        {/* Display Name Row */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '8px 0' }}>
          <CheckCircle size={18} color="var(--primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Nama Tampilan</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {user.displayName || 'Belum diatur'}
            </div>
          </div>
        </div>

        {/* Email if available */}
        {user.email && (
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '8px 0' }}>
            <Mail size={18} color="var(--primary)" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Email</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{user.email}</div>
            </div>
          </div>
        )}
      </div>

      {/* End-to-End Encryption Info Card */}
      <div
        style={{
          padding: '18px 20px',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border)',
          marginTop: '10px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary-container)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
              flexShrink: 0,
            }}
          >
            <Lock size={18} />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
              Enkripsi End-to-End
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: '18px' }}>
              Pesan dan panggilan Anda dengan kontak ini diamankan dengan enkripsi end-to-end. Tidak ada pihak luar yang dapat membaca atau mendengarkannya.
            </div>
          </div>
        </div>
      </div>

      {/* Full-Screen Avatar Image Preview Modal Popup rendered directly to document.body */}
      {isAvatarModalOpen && user.avatarUrl && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setIsAvatarModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.92)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 99999,
            backdropFilter: 'blur(10px)',
            userSelect: 'none',
          }}
        >
          {/* Top Bar Header */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              height: '64px',
              padding: '0 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              flexShrink: 0,
            }}
          >
            {/* User details left side */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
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
                  fontSize: '16px',
                  overflow: 'hidden',
                  flexShrink: 0,
                }}
              >
                <img
                  src={user.avatarUrl}
                  alt={user.username}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF', lineHeight: '1.2' }}>
                  {user.displayName || user.username}
                </div>
                <div style={{ fontSize: '12px', color: 'rgba(255, 255, 255, 0.65)' }}>
                  Foto Profil &bull; @{user.username}
                </div>
              </div>
            </div>

            {/* Action buttons right side */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <a
                href={user.avatarUrl}
                download={`${user.username}-avatar.jpg`}
                target="_blank"
                rel="noreferrer"
                title="Unduh Foto Profil"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: 'none',
                  textDecoration: 'none',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
              >
                <Download size={20} />
              </a>

              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(false)}
                title="Tutup (Esc)"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.6)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* Centered Image Container */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              overflow: 'hidden',
            }}
          >
            <img
              src={user.avatarUrl}
              alt={user.username}
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '90vw',
                maxHeight: 'calc(100vh - 120px)',
                width: 'auto',
                height: 'auto',
                borderRadius: '12px',
                objectFit: 'contain',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
                cursor: 'default',
              }}
            />
          </div>
        </div>,
        document.body
      )}

      {/* Shared Media Image Full Preview Modal rendered directly to document.body */}
      {selectedPreviewImage && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setSelectedPreviewImage(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.92)',
            display: 'flex',
            flexDirection: 'column',
            zIndex: 99999,
            backdropFilter: 'blur(10px)',
            userSelect: 'none',
          }}
        >
          {/* Top Bar Header */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              height: '64px',
              padding: '0 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'rgba(15, 23, 42, 0.65)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
              flexShrink: 0,
            }}
          >
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#FFFFFF' }}>
              Pratinjau Media Bersama
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <a
                href={selectedPreviewImage}
                download="media-file.jpg"
                target="_blank"
                rel="noreferrer"
                title="Unduh Gambar"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: 'none',
                  textDecoration: 'none',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.25)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
              >
                <Download size={20} />
              </a>

              <button
                type="button"
                onClick={() => setSelectedPreviewImage(null)}
                title="Tutup (Esc)"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  border: 'none',
                  transition: 'background-color 0.15s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.6)')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)')}
              >
                <X size={22} />
              </button>
            </div>
          </div>

          {/* Centered Image Container */}
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
              overflow: 'hidden',
            }}
          >
            <img
              src={selectedPreviewImage}
              alt="Preview Media"
              onClick={(e) => e.stopPropagation()}
              style={{
                maxWidth: '90vw',
                maxHeight: 'calc(100vh - 120px)',
                width: 'auto',
                height: 'auto',
                borderRadius: '12px',
                objectFit: 'contain',
                boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
                cursor: 'default',
              }}
            />
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
