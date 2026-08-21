import React, { useState, useEffect } from 'react';
import { ShieldCheck, ArrowLeft, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Props {
  email: string;
  onBack: () => void;
  persist?: boolean;
  purpose?: 'EMAIL_VERIFICATION' | 'TWO_FACTOR_LOGIN';
}

export const TwoFactorForm: React.FC<Props> = ({ email, onBack, persist = true, purpose = 'TWO_FACTOR_LOGIN' }) => {
  const { loginWithTokens } = useAuth();
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [countdown, setCountdown] = useState(120);
  const [error, setError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatCountdown = (secs: number) => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6) {
      setError('Kode OTP harus 6 digit angka');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const res = await api.post(
        purpose === 'EMAIL_VERIFICATION' ? '/auth/verify-otp' : '/auth/verify-2fa',
        {
          email,
          code: code.trim(),
        },
      );

      const user = res.data.user || {
        id: res.data.id,
        email: res.data.email,
        username: res.data.username,
        displayName: res.data.displayName,
        avatarUrl: res.data.avatarUrl,
        isEmailVerified: res.data.isEmailVerified,
        isTwoFactorEnabled: res.data.isTwoFactorEnabled,
        isProfileComplete: res.data.isProfileComplete,
      };

      loginWithTokens(
        { accessToken: res.data.accessToken, refreshToken: res.data.refreshToken },
        user,
        persist
      );
    } catch (err: any) {
      setError(err.response?.data?.message || 'Kode verifikasi salah atau kedaluwarsa');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    setError(null);
    setResendMessage(null);
    try {
      await api.post('/auth/resend-otp', { email, purpose });
      setCountdown(120);
      setResendMessage('Kode verifikasi baru telah dikirim ke email Anda.');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal mengirim ulang OTP');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '380px', margin: '0 auto', textAlign: 'center' }}>
      <div
        style={{
          width: '52px',
          height: '52px',
          borderRadius: '50%',
          backgroundColor: 'var(--primary-container)',
          color: 'var(--primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 16px',
        }}
      >
        <ShieldCheck size={28} />
      </div>

      <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary)' }}>
        Verifikasi 2 Langkah
      </h3>
      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: '20px' }}>
        Kode verifikasi 6 digit telah dikirimkan ke <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
      </p>

      {error && (
        <div
          style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 14px',
            marginBottom: '16px',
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

      {resendMessage && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid var(--success)',
            borderRadius: 'var(--radius-sm)',
            padding: '10px 14px',
            marginBottom: '16px',
            color: 'var(--success)',
            fontSize: '13px',
          }}
        >
          {resendMessage}
        </div>
      )}

      <form onSubmit={handleVerify}>
        <div style={{ marginBottom: '20px' }}>
          <input
            type="text"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
            autoFocus
            style={{
              width: '100%',
              padding: '12px',
              background: 'var(--bg-input)',
              border: '2px solid var(--primary)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-primary)',
              fontSize: '28px',
              fontWeight: 800,
              letterSpacing: '10px',
              textAlign: 'center',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || code.length !== 6}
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
            opacity: isLoading || code.length !== 6 ? 0.6 : 1,
          }}
        >
          {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Verifikasi & Masuk'}
        </button>
      </form>

      <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <button
          type="button"
          onClick={handleResend}
          disabled={countdown > 0 || isResending}
          style={{
            fontSize: '13px',
            color: countdown > 0 ? 'var(--text-muted)' : 'var(--primary)',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          {isResending ? <RefreshCw className="animate-spin" size={14} /> : null}
          {countdown > 0 ? `Kirim ulang kode dalam ${formatCountdown(countdown)}` : 'Kirim Ulang Kode OTP'}
        </button>

        <button
          type="button"
          onClick={onBack}
          style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
          }}
        >
          <ArrowLeft size={14} /> Kembali ke Login
        </button>
      </div>
    </div>
  );
};
