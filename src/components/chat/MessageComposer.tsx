import React, { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  Image as ImageIcon,
  FileText,
  Mic,
  Trash2,
  X,
  Loader2,
  Pencil,
} from 'lucide-react';
import type { Message } from '../../types';
import { WavAudioRecorder } from '../../utils/audioRecorder';
import { socketService } from '../../services/socket';

interface Props {
  conversationId: string;
  otherUsername: string;
  currentUserId?: string;
  replyingTo: Message | null;
  onCancelReply: () => void;
  editingMessage?: Message | null;
  onCancelEdit?: () => void;
  onSaveEdit?: (messageId: string, newContent: string) => Promise<void>;
  onSendMessage: (payload: { content: string; file?: File | null }) => Promise<void>;
  onSendVoiceNote: (file: File, durationSeconds: number) => Promise<void>;
  isSending: boolean;
}

export const MessageComposer: React.FC<Props> = ({
  conversationId,
  otherUsername,
  currentUserId,
  replyingTo,
  onCancelReply,
  editingMessage,
  onCancelEdit,
  onSaveEdit,
  onSendMessage,
  onSendVoiceNote,
  isSending,
}) => {
  const [inputText, setInputText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  // Auto-fill and focus when editing message
  useEffect(() => {
    if (editingMessage) {
      setInputText(editingMessage.content || '');
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      }, 50);
    }
  }, [editingMessage]);

  // Voice Note (VN) Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const wavRecorderRef = useRef<WavAudioRecorder | null>(null);
  const recordingTimerRef = useRef<any>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimeoutRef = useRef<any>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollHeight, 22), 140)}px`;
    }
  }, [inputText]);

  // Clean up timers & audio recorder on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (wavRecorderRef.current) {
        wavRecorderRef.current.cancel();
      }
    };
  }, []);

  // Clean up object URL when file preview changes or unmounts
  useEffect(() => {
    return () => {
      if (filePreviewUrl) {
        URL.revokeObjectURL(filePreviewUrl);
      }
    };
  }, [filePreviewUrl]);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    if (!conversationId) return;

    // Emit typing indicator with debounce
    socketService.sendTyping(conversationId, true);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketService.sendTyping(conversationId, false);
    }, 2000);
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>, isImage: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(file);
    if (isImage) {
      setFilePreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleClearSelectedFile = () => {
    if (filePreviewUrl) {
      URL.revokeObjectURL(filePreviewUrl);
    }
    setSelectedFile(null);
    setFilePreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const startRecording = async () => {
    try {
      const recorder = new WavAudioRecorder();
      await recorder.start();
      wavRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      alert('Tidak dapat mengakses mikrofon. Pastikan izin mikrofon telah diberikan.');
    }
  };

  const stopAndCancelRecording = () => {
    if (wavRecorderRef.current) {
      wavRecorderRef.current.cancel();
      wavRecorderRef.current = null;
    }
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const stopAndSendRecording = async () => {
    if (!wavRecorderRef.current) return;

    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    setIsRecording(false);
    const totalRecordedSec = recordingSeconds;
    setRecordingSeconds(0);

    try {
      const { file, durationSeconds } = await wavRecorderRef.current.stop();
      wavRecorderRef.current = null;
      await onSendVoiceNote(file, durationSeconds || totalRecordedSec);
    } catch (err) {
      alert('Gagal mengirim pesan suara');
    }
  };

  const formatRecordingTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleSend = async () => {
    if ((!inputText.trim() && !selectedFile) || isSending) return;
    const textToSend = inputText;
    const fileToSend = selectedFile;

    if (editingMessage && onSaveEdit) {
      await onSaveEdit(editingMessage.id, textToSend.trim());
      setInputText('');
      return;
    }

    setInputText('');
    handleClearSelectedFile();

    await onSendMessage({ content: textToSend, file: fileToSend });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
      {/* Edit Message Banner */}
      {editingMessage && (
        <div
          style={{
            padding: '8px 16px',
            backgroundColor: 'var(--bg-card)',
            borderTop: '1px solid var(--border)',
            borderLeft: '4px solid var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
            <Pencil size={16} color="var(--primary)" style={{ flexShrink: 0 }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}>
                Mengedit Pesan
              </div>
              <div
                style={{
                  fontSize: '13px',
                  color: 'var(--text-secondary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {editingMessage.content}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelEdit}
            title="Batalkan Edit"
            style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer', padding: '4px' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Reply Banner */}
      {replyingTo && !editingMessage && (
        <div
          style={{
            padding: '8px 16px',
            backgroundColor: 'var(--bg-card)',
            borderTop: '1px solid var(--border)',
            borderLeft: '4px solid var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)' }}>
              Membalas {replyingTo.senderId === currentUserId ? 'diri sendiri' : `@${otherUsername}`}
            </div>
            <div
              style={{
                fontSize: '13px',
                color: 'var(--text-secondary)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {replyingTo.content || (replyingTo.mediaType === 'IMAGE' ? 'Foto' : 'Lampiran')}
            </div>
          </div>
          <button
            type="button"
            onClick={onCancelReply}
            style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Attachment Preview Modal/Banner */}
      {selectedFile && (
        <div
          style={{
            padding: '12px 16px',
            backgroundColor: 'var(--bg-card)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          {filePreviewUrl ? (
            <img
              src={filePreviewUrl}
              alt="Preview"
              style={{ width: '48px', height: '48px', objectFit: 'cover', borderRadius: '8px' }}
            />
          ) : (
            <div
              style={{
                width: '48px',
                height: '48px',
                borderRadius: '8px',
                backgroundColor: 'var(--bg-input)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileText size={24} color="var(--primary)" />
            </div>
          )}
          <div style={{ flex: 1, minWidth: 0 }}>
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
              {selectedFile.name}
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {(selectedFile.size / 1024).toFixed(1)} KB
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearSelectedFile}
            style={{ color: 'var(--text-muted)', background: 'transparent', border: 'none', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Composer Input Area */}
      <div
        style={{
          padding: '10px 16px',
          backgroundColor: 'var(--bg-card)',
          borderTop: '1px solid var(--border)',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          position: 'relative',
        }}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => handleFileSelected(e, false)}
          style={{ display: 'none' }}
        />
        <input
          type="file"
          ref={imageInputRef}
          accept="image/*"
          onChange={(e) => handleFileSelected(e, true)}
          style={{ display: 'none' }}
        />

        {isRecording ? (
          /* Voice Note Recording Live Bar */
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: 'var(--bg-input)',
              borderRadius: '24px',
              padding: '8px 16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div
                style={{
                  width: '10px',
                  height: '10px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--danger)',
                  animation: 'pulse 1s infinite',
                }}
              />
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>
                Merekam audio... {formatRecordingTime(recordingSeconds)}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                onClick={stopAndCancelRecording}
                title="Batalkan Rekaman"
                style={{
                  color: 'var(--danger)',
                  padding: '6px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <Trash2 size={18} />
              </button>
              <button
                type="button"
                onClick={stopAndSendRecording}
                title="Kirim Rekaman Suara"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  padding: '6px 12px',
                  borderRadius: '16px',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <Send size={14} />
                <span>Kirim</span>
              </button>
            </div>
          </div>
        ) : (
          /* Normal Composer Input */
          <>
            {/* Attachment Buttons */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Kirim Berkas / Dokumen"
              style={{
                width: '36px',
                height: '36px',
                color: 'var(--text-secondary)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <Paperclip size={20} />
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              title="Kirim Foto"
              style={{
                width: '36px',
                height: '36px',
                color: 'var(--text-secondary)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
              }}
            >
              <ImageIcon size={20} />
            </button>

            {/* Text Input */}
            <div
              style={{
                flex: 1,
                backgroundColor: 'var(--bg-input)',
                borderRadius: '12px',
                padding: '9px 14px',
                display: 'flex',
                alignItems: 'center',
                border: '1px solid var(--border-subtle)',
                minHeight: '40px',
              }}
            >
              <textarea
                ref={textareaRef}
                value={inputText}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Ketik pesan..."
                rows={1}
                style={{
                  width: '100%',
                  height: '22px',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  lineHeight: '22px',
                  resize: 'none',
                  maxHeight: '140px',
                  overflowY: 'auto',
                  border: 'none',
                  outline: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'block',
                }}
              />
            </div>

            {/* Mic (Voice Note) or Send Button */}
            {inputText.trim() || selectedFile ? (
              <button
                type="button"
                onClick={handleSend}
                disabled={isSending}
                title="Kirim Pesan"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  opacity: isSending ? 0.5 : 1,
                  border: 'none',
                  cursor: isSending ? 'not-allowed' : 'pointer',
                }}
              >
                {isSending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </button>
            ) : (
              <button
                type="button"
                onClick={startRecording}
                title="Rekam Pesan Suara"
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--bg-active)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                <Mic size={20} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
