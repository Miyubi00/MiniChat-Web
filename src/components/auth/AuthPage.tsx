import React, { useState, useEffect } from 'react';
import { MessageSquare, Sun, Moon, Lock, Laptop, ChevronRight, ArrowLeft } from 'lucide-react';
import { useTheme, THEME_PRESETS } from '../../context/ThemeContext';
import { QrCodeLogin } from './QrCodeLogin';
import { EmailLoginForm } from './EmailLoginForm';
import { RegisterForm } from './RegisterForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';
import { TwoFactorForm } from './TwoFactorForm';

type AuthView = 'QR' | 'EMAIL' | 'REGISTER' | 'FORGOT' | '2FA';
type OtpPurpose = 'EMAIL_VERIFICATION' | 'TWO_FACTOR_LOGIN';

const parseAuthViewFromUrl = (): { view: AuthView; email: string } => {
  if (typeof window === 'undefined') return { view: 'QR', email: '' };
  const params = new URLSearchParams(window.location.search);
  const auth = params.get('auth')?.toUpperCase();
  const email = params.get('email') || '';

  if (auth === 'EMAIL') return { view: 'EMAIL', email };
  if (auth === 'REGISTER') return { view: 'REGISTER', email };
  if (auth === 'FORGOT') return { view: 'FORGOT', email };
  if (auth === '2FA') return { view: '2FA', email };
  return { view: 'QR', email: '' };
};

export const AuthPage: React.FC = () => {
  const { mode, preset, setPreset, toggleMode } = useTheme();
  const initial = parseAuthViewFromUrl();
  const [view, setView] = useState<AuthView>(initial.view);
  const [twoFactorEmail, setTwoFactorEmail] = useState<string>(initial.email);
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>('TWO_FACTOR_LOGIN');
  const [stayLoggedIn, setStayLoggedIn] = useState<boolean>(true);

  const updateView = (newView: AuthView, email?: string, purpose?: OtpPurpose) => {
    setView(newView);
    if (email !== undefined) setTwoFactorEmail(email);
    if (purpose !== undefined) setOtpPurpose(purpose);

    const url = new URL(window.location.href);
    if (newView === 'QR') {
      url.searchParams.delete('auth');
      url.searchParams.delete('email');
    } else {
      url.searchParams.set('auth', newView.toLowerCase());
      if (email || (newView === '2FA' && twoFactorEmail)) {
        url.searchParams.set('email', email || twoFactorEmail);
      } else {
        url.searchParams.delete('email');
      }
    }
    const searchString = url.searchParams.toString();
    const newPath = url.pathname + (searchString ? '?' + searchString : '');
    window.history.pushState({ authView: newView }, '', newPath);
  };

  useEffect(() => {
    // Sanitize any leftover chat parameters (?chat=..., ?msg=..., etc.) when on AuthPage
    if (typeof window !== 'undefined') {
      const currentParams = new URLSearchParams(window.location.search);
      const auth = currentParams.get('auth');
      const email = currentParams.get('email');

      const cleanParams = new URLSearchParams();
      if (auth) cleanParams.set('auth', auth);
      if (email) cleanParams.set('email', email);

      const newSearch = cleanParams.toString();
      const newUrl = window.location.pathname + (newSearch ? '?' + newSearch : '');
      if (window.location.search !== (newSearch ? '?' + newSearch : '')) {
        window.history.replaceState({ authView: initial.view }, '', newUrl);
      }
    }

    const handlePopState = () => {
      const parsed = parseAuthViewFromUrl();
      setView(parsed.view);
      setTwoFactorEmail(parsed.email);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleRequires2FA = (email: string, purpose: OtpPurpose) => {
    updateView('2FA', email, purpose);
  };

  const handleRegistered = (email: string) => {
    updateView('2FA', email, 'EMAIL_VERIFICATION');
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
        position: 'relative',
        overflowY: 'auto',
        padding: '36px 20px',
        boxSizing: 'border-box',
      }}
    >
      {/* Main Content Container (Centered cleanly in viewport) */}
      <div
        style={{
          width: '100%',
          maxWidth: '940px',
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          margin: 'auto 0',
        }}
      >
        {/* Top Navigation Bar inside Header */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '20px',
            padding: '4px 0',
          }}
        >
          {/* Brand Logo & Name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '12px',
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-text-on)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <MessageSquare size={22} fill="var(--primary-text-on)" color="transparent" />
            </div>
            <span
              style={{
                fontSize: '22px',
                fontWeight: 800,
                color: 'var(--text-primary)',
                letterSpacing: '-0.3px',
              }}
            >
              MiniChat
            </span>
          </div>

          {/* Theme Presets & Dark Mode Toggle */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* 4 Color Preset Dots */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {THEME_PRESETS.map((p) => {
                const isSelected = preset === p.id;
                const dotBg = mode === 'dark' && p.id === 'noir' ? '#71717A' : p.color;
                return (
                  <button
                    key={p.id}
                    onClick={() => setPreset(p.id)}
                    title={p.name}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '50%',
                      backgroundColor: dotBg,
                      border: isSelected ? '2px solid var(--text-primary)' : '2px solid transparent',
                      transform: isSelected ? 'scale(1.2)' : 'scale(1)',
                      transition: 'all 0.15s ease',
                      cursor: 'pointer',
                    }}
                  />
                );
              })}
            </div>

            {/* Light/Dark Mode Switch */}
            <button
              onClick={toggleMode}
              title={mode === 'light' ? 'Beralih ke Tema Gelap' : 'Beralih ke Tema Terang'}
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
              }}
            >
              {mode === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>
        </div>

        {/* Top Banner Card (WhatsApp Web Windows Banner Style) */}
        <div
          style={{
            width: '100%',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '16px',
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '16px',
            boxShadow: 'var(--shadow-md)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                backgroundColor: 'var(--primary-container)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Laptop size={22} />
            </div>
            <div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                Unduh MiniChat untuk Ponsel & Desktop
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Dapatkan fitur lengkap panggilan, pemindaian QR instan, dan sinkronisasi real-time.
              </div>
            </div>
          </div>

          <button
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-text-on)',
              padding: '8px 20px',
              borderRadius: 'var(--radius-full)',
              fontSize: '13px',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
            }}
          >
            Unduh App
          </button>
        </div>

        {/* Main WhatsApp-Style 2-Column Card */}
        <div
          style={{
            width: '100%',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border)',
            borderRadius: '20px',
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden',
            padding: view === 'QR' ? '40px 44px' : '36px 40px',
          }}
        >
          {view === 'QR' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '36px', alignItems: 'center' }}>
              {/* Left Column: Numbered Instructions */}
              <div style={{ flex: '1 1 420px' }}>
                <h1
                  style={{
                    fontSize: '26px',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                    marginBottom: '24px',
                    lineHeight: '1.2',
                  }}
                >
                  Pindai untuk masuk
                </h1>

                <ol
                  style={{
                    listStyle: 'none',
                    padding: 0,
                    margin: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    marginBottom: '24px',
                  }}
                >
                  <li style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '22px' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '1px solid var(--border-strong)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      1
                    </span>
                    <span>
                      Buka <strong>MiniChat</strong> di ponsel Anda.
                    </span>
                  </li>

                  <li style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '22px' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '1px solid var(--border-strong)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      2
                    </span>
                    <span>
                      Buka menu <strong>Pengaturan</strong> &gt; <strong>Perangkat Tertaut</strong>.
                    </span>
                  </li>

                  <li style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', fontSize: '15px', color: 'var(--text-secondary)', lineHeight: '22px' }}>
                    <span
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        border: '1px solid var(--border-strong)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        flexShrink: 0,
                        marginTop: '1px',
                      }}
                    >
                      3
                    </span>
                    <span>
                      Ketuk <strong>Tautkan Perangkat Baru</strong> dan arahkan kamera ke kode QR ini.
                    </span>
                  </li>
                </ol>

                {/* Bottom Row inside left column: Stay logged in & Switch to Email */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '16px',
                    paddingTop: '18px',
                    borderTop: '1px solid var(--border)',
                  }}
                >
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={stayLoggedIn}
                      onChange={(e) => setStayLoggedIn(e.target.checked)}
                      style={{ accentColor: 'var(--primary)', width: '16px', height: '16px', cursor: 'pointer' }}
                    />
                    <span>Tetap masuk di peramban ini</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => updateView('EMAIL')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '13px',
                      fontWeight: 700,
                      color: 'var(--primary)',
                    }}
                  >
                    <span>Masuk dengan email</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* Right Column: Flat QR Code Display */}
              <div style={{ flex: '0 0 auto', margin: '0 auto' }}>
                <QrCodeLogin persist={stayLoggedIn} />
              </div>
            </div>
          ) : (
            /* Alternate Form View: Email / Register / Forgot / 2FA */
            <div>
              <div style={{ marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => updateView('QR')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-input)',
                  }}
                >
                  <ArrowLeft size={14} /> Kembali ke Pindai QR
                </button>
              </div>

              {view === 'EMAIL' && (
                <EmailLoginForm
                  onRequires2FA={handleRequires2FA}
                  onForgotPassword={() => updateView('FORGOT')}
                  onRegisterClick={() => updateView('REGISTER')}
                  persist={stayLoggedIn}
                />
              )}

              {view === 'REGISTER' && (
                <RegisterForm
                  onBackToLogin={() => updateView('EMAIL')}
                  onRegistered={handleRegistered}
                />
              )}

              {view === 'FORGOT' && (
                <ForgotPasswordForm
                  onBackToLogin={() => updateView('EMAIL')}
                />
              )}

              {view === '2FA' && (
                <TwoFactorForm
                  email={twoFactorEmail}
                  onBack={() => updateView('EMAIL')}
                  persist={stayLoggedIn}
                  purpose={otpPurpose}
                />
              )}
            </div>
          )}
        </div>

        {/* WhatsApp Web Style Footer */}
        <div
          style={{
            marginTop: '28px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '10px',
            textAlign: 'center',
          }}
        >
          {view === 'QR' && (
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Belum punya akun MiniChat?{' '}
              <button
                onClick={() => updateView('REGISTER')}
                style={{ color: 'var(--primary)', fontWeight: 700 }}
              >
                Daftar sekarang &gt;
              </button>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)' }}>
            <Lock size={14} />
            <span>Pesan pribadi Anda terenkripsi secara aman end-to-end</span>
          </div>

          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
            Ketentuan & Kebijakan Privasi MiniChat
          </div>
        </div>
      </div>
    </div>
  );
};
