import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Props {
  onRequires2FA: (email: string, purpose: 'EMAIL_VERIFICATION' | 'TWO_FACTOR_LOGIN') => void;
  onForgotPassword: () => void;
  onRegisterClick: () => void;
  persist?: boolean;
}

export const EmailLoginForm: React.FC<Props> = ({
  onRequires2FA,
  onForgotPassword,
  onRegisterClick,
  persist = true,
}) => {
  const { loginWithTokens } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Email dan kata sandi wajib diisi');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const res = await api.post('/auth/login', {
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.data.twoFactorRequired || res.data.requiresTwoFactor) {
        onRequires2FA(email.trim().toLowerCase(), 'TWO_FACTOR_LOGIN');
        return;
      }

      if (res.data.otpRequired) {
        onRequires2FA(email.trim().toLowerCase(), 'EMAIL_VERIFICATION');
        return;
      }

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
      const msg = err.response?.data?.message || 'Login gagal. Periksa email atau password Anda.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ width: '100%', maxWidth: '380px', margin: '0 auto' }}>
      {error && (
        <div
          style={{
            background: 'var(--danger-bg)',
            border: '1px solid var(--danger)',
            borderRadius: 'var(--radius-sm)',
            padding: '12px 14px',
            marginBottom: '18px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: 'var(--danger)',
            fontSize: '13px',
          }}
        >
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Email Input */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
          Alamat Email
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
          <Mail size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            required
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

      {/* Password Input */}
      <div style={{ marginBottom: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            Kata Sandi
          </label>
          <button
            type="button"
            onClick={onForgotPassword}
            style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600 }}
          >
            Lupa Sandi?
          </button>
        </div>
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
          <Lock size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimal 8 karakter"
            required
            style={{
              width: '100%',
              padding: '11px 0',
              background: 'transparent',
              color: 'var(--text-primary)',
              fontSize: '14px',
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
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
          marginTop: '16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          opacity: isLoading ? 0.7 : 1,
        }}
      >
        {isLoading ? (
          <>
            <Loader2 className="animate-spin" size={18} />
            <span>Memproses...</span>
          </>
        ) : (
          <>
            <span>Masuk ke Akun</span>
            <ArrowRight size={18} />
          </>
        )}
      </button>

      {/* Register Link */}
      <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
        Belum punya akun?{' '}
        <button
          type="button"
          onClick={onRegisterClick}
          style={{ color: 'var(--primary)', fontWeight: 700 }}
        >
          Daftar Sekarang
        </button>
      </div>
    </form>
  );
};
