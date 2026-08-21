import React, { useState, useEffect } from 'react';
import { Mail, Lock, KeyRound, ArrowLeft, Loader2, AlertCircle, CheckCircle, RefreshCw } from 'lucide-react';
import { api } from '../../services/api';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface Props {
  onBackToLogin: () => void;
}

export const ForgotPasswordForm: React.FC<Props> = ({ onBackToLogin }) => {
  const [step, setStep] = useState<'REQUEST' | 'RESET' | 'SUCCESS'>('REQUEST');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [countdown, setCountdown] = useState(120);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let timer: any;
    if (step === 'RESET') {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [step]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Email wajib diisi');
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setCountdown(120);
      setStep('RESET');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal mengirim kode reset password');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError('Kode OTP harus 6 digit');
      return;
    }
    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      await api.post('/auth/reset-password', {
        email: email.trim().toLowerCase(),
        code: code.trim(),
        newPassword,
      });
      setStep('SUCCESS');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal mereset kata sandi. Periksa kode OTP Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || isResending) return;
    setIsResending(true);
    setError(null);
    try {
      await api.post('/auth/resend-otp', { email: email.trim().toLowerCase(), purpose: 'PASSWORD_RESET' });
      setCountdown(120);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Gagal mengirim ulang kode OTP');
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: '380px', margin: '0 auto' }}>
      {step === 'SUCCESS' ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <CheckCircle size={56} color="var(--success)" style={{ margin: '0 auto 16px' }} />
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Kata Sandi Berhasil Direset!
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Silakan masuk kembali menggunakan kata sandi baru Anda.
          </p>
          <button
            type="button"
            onClick={onBackToLogin}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              borderRadius: 'var(--radius-sm)',
              fontSize: '14px',
              fontWeight: 700,
            }}
          >
            Masuk Sekarang
          </button>
        </div>
      ) : step === 'REQUEST' ? (
        <form onSubmit={handleRequestOtp}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary)', textAlign: 'center' }}>
            Lupa Kata Sandi?
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', textAlign: 'center' }}>
            Masukkan email akun MiniChat Anda untuk menerima 6 digit kode verifikasi reset kata sandi
          </p>

          {error && (
            <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: '16px', color: 'var(--danger)', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Email Terdaftar
            </label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '0 14px' }}>
              <Mail size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                required
                style={{ width: '100%', padding: '11px 0', background: 'transparent', color: 'var(--text-primary)', fontSize: '14px' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{ width: '100%', padding: '12px', backgroundColor: 'var(--primary)', color: '#FFFFFF', borderRadius: 'var(--radius-sm)', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: isLoading ? 0.7 : 1 }}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Kirim Kode Verifikasi'}
          </button>

          <div style={{ textAlign: 'center', marginTop: '18px' }}>
            <button type="button" onClick={onBackToLogin} style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <ArrowLeft size={14} /> Kembali ke Login
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleResetPassword}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, marginBottom: '6px', color: 'var(--text-primary)', textAlign: 'center' }}>
            Reset Kata Sandi
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', textAlign: 'center' }}>
            Masukkan kode 6 digit dari email dan tentukan kata sandi baru Anda
          </p>

          {error && (
            <div style={{ background: 'var(--danger-bg)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-sm)', padding: '10px 14px', marginBottom: '16px', color: 'var(--danger)', fontSize: '13px', display: 'flex', gap: '8px', alignItems: 'center' }}>
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Kode OTP (6 Digit)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '0 14px' }}>
              <KeyRound size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="text"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                style={{ width: '100%', padding: '11px 0', background: 'transparent', color: 'var(--text-primary)', fontSize: '16px', letterSpacing: '4px' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Kata Sandi Baru
            </label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '0 14px' }}>
              <Lock size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                required
                style={{ width: '100%', padding: '11px 0', background: 'transparent', color: 'var(--text-primary)', fontSize: '14px' }}
              />
            </div>
            <PasswordStrengthMeter password={newPassword} />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Ulangi Kata Sandi Baru
            </label>
            <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-input)', border: '1px solid var(--border-strong)', borderRadius: 'var(--radius-sm)', padding: '0 14px' }}>
              <Lock size={18} color="var(--text-muted)" style={{ marginRight: '10px' }} />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ketik ulang sandi baru"
                required
                style={{ width: '100%', padding: '11px 0', background: 'transparent', color: 'var(--text-primary)', fontSize: '14px' }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{ width: '100%', padding: '12px', backgroundColor: 'var(--primary)', color: '#FFFFFF', borderRadius: 'var(--radius-sm)', fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: isLoading ? 0.7 : 1 }}
          >
            {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Simpan Kata Sandi Baru'}
          </button>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', fontSize: '12px' }}>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={countdown > 0 || isResending}
              style={{ color: countdown > 0 ? 'var(--text-muted)' : 'var(--primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}
            >
              {isResending ? <RefreshCw className="animate-spin" size={12} /> : null}
              {countdown > 0 ? `Kirim ulang (${countdown}s)` : 'Kirim Ulang OTP'}
            </button>
            <button type="button" onClick={() => setStep('REQUEST')} style={{ color: 'var(--text-secondary)' }}>
              Ganti Email
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
