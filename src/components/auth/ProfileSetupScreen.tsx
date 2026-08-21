import React, { useState, useRef, useEffect } from 'react';
import { Camera, User, AtSign, ArrowRight, Loader2, AlertCircle, Sparkles } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { cropAndCompressAvatar } from '../../utils/imageCompressor';

export const ProfileSetupScreen: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [username, setUsername] = useState(user?.username || '');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatarUrl || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('view', 'profile-setup');
    const search = url.searchParams.toString();
    window.history.replaceState({}, '', url.pathname + (search ? '?' + search : ''));
  }, []);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 15 * 1024 * 1024) {
        setError('Ukuran file foto profil maksimal 15MB');
        return;
      }
      try {
        setError(null);
        // Automatically crop to 1:1 square & compress to max 512x512 JPEG (~50KB)
        const processedFile = await cropAndCompressAvatar(file, 512, 0.82);
        setSelectedFile(processedFile);
        setAvatarPreview(URL.createObjectURL(processedFile));
      } catch (err: any) {
        setError(err.message || 'Gagal memproses gambar');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDisplayName = displayName.trim();
    const cleanUsername = username.trim().toLowerCase().replace(/^@/, '');

    if (!cleanDisplayName) {
      setError('Nama tampilan wajib diisi');
      return;
    }

    if (!cleanUsername) {
      setError('Username wajib diisi');
      return;
    }

    if (cleanUsername.length < 3) {
      setError('Username minimal 3 karakter');
      return;
    }

    if (!/^[a-z0-9_.]+$/.test(cleanUsername)) {
      setError('Username hanya boleh berisi huruf kecil, angka, garis bawah (_), dan titik (.)');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // 1. Upload avatar if selected
      let updatedAvatarUrl = user?.avatarUrl || null;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const avatarRes = await api.patch('/users/me/avatar', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (avatarRes.data?.avatarUrl) {
          updatedAvatarUrl = avatarRes.data.avatarUrl;
        }
      }

      // 2. Update profile displayName & username
      const profileRes = await api.patch('/users/me', {
        displayName: cleanDisplayName,
        username: cleanUsername,
      });

      const finalUser = {
        ...(user || {}),
        ...profileRes.data,
        avatarUrl: updatedAvatarUrl || profileRes.data.avatarUrl,
        isProfileComplete: true,
      };

      updateUser(finalUser);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Gagal memperbarui profil. Username mungkin sudah digunakan.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      style={{
        width: '100vw',
        minHeight: '100vh',
        backgroundColor: 'var(--bg-app)',
        color: 'var(--text-primary)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border)',
          borderRadius: '20px',
          padding: '36px 32px',
          boxShadow: 'var(--shadow-lg)',
          textAlign: 'center',
        }}
      >
        {/* Badge Icon */}
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            backgroundColor: 'var(--primary-container)',
            color: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
          }}
        >
          <Sparkles size={24} />
        </div>

        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
          Lengkapi Profil Anda
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '28px', lineHeight: '20px' }}>
          Tentukan nama tampilan dan username unik Anda agar teman dapat menemukan dan menghubungi Anda di MiniChat.
        </p>

        {error && (
          <div
            style={{
              background: 'var(--danger-bg)',
              border: '1px solid var(--danger)',
              borderRadius: 'var(--radius-sm)',
              padding: '10px 14px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              color: 'var(--danger)',
              fontSize: '13px',
              textAlign: 'left',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Avatar Upload Picker */}
          <div style={{ marginBottom: '24px', position: 'relative', display: 'inline-block' }}>
            <div
              onClick={() => fileInputRef.current?.click()}
              style={{
                width: '96px',
                height: '96px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-input)',
                border: '2px dashed var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                overflow: 'hidden',
                position: 'relative',
                margin: '0 auto',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt="Avatar Preview"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <User size={40} color="var(--text-muted)" />
              )}

              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  backgroundColor: 'rgba(0, 0, 0, 0.55)',
                  padding: '4px 0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                }}
              >
                <Camera size={16} />
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarChange}
              style={{ display: 'none' }}
            />
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '8px' }}>
              Ketuk untuk memilih foto profil
            </div>
          </div>

          {/* Display Name Input */}
          <div style={{ marginBottom: '16px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Nama Tampilan (Nama Lengkap / Panggilan)
            </label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                padding: '0 14px',
              }}
            >
              <User size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Daffa Pratama"
                required
                maxLength={50}
                style={{
                  width: '100%',
                  padding: '11px 0',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              />
            </div>
          </div>

          {/* Username Input */}
          <div style={{ marginBottom: '24px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Username Unik
            </label>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'var(--bg-input)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-sm)',
                padding: '0 14px',
              }}
            >
              <AtSign size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                placeholder="daffapratama"
                required
                maxLength={30}
                style={{
                  width: '100%',
                  padding: '11px 0',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                }}
              />
            </div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
              Digunakan orang lain untuk mencari akun Anda.
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
              fontSize: '14px',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              opacity: isLoading ? 0.7 : 1,
              cursor: 'pointer',
            }}
          >
            {isLoading ? (
              <>
                <Loader2 className="animate-spin" size={18} />
                <span>Menyimpan Profil...</span>
              </>
            ) : (
              <>
                <span>Selesai & Masuk ke MiniChat</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
