import React, { useState, useEffect, useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, CheckCircle, AlertCircle, MessageSquare } from 'lucide-react';
import { api } from '../../services/api';
import { socketService } from '../../services/socket';
import { useAuth } from '../../context/AuthContext';

interface QrCodeLoginProps {
  onStatusChange?: (status: 'loading' | 'ready' | 'linked' | 'expired') => void;
  persist?: boolean;
}

const FIVE_MINUTES_MS = 5 * 60 * 1000; // 5 minutes idle timeout
const AUTO_REFRESH_INTERVAL_MS = 50 * 1000; // auto-refresh QR token every 50 seconds

export const QrCodeLogin: React.FC<QrCodeLoginProps> = ({ persist = true }) => {
  const { loginWithTokens } = useAuth();
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrData, setQrData] = useState<string | null>(null);
  const [isExpired, setIsExpired] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLinked, setIsLinked] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const autoRefreshTimerRef = useRef<any>(null);
  const pollingRef = useRef<any>(null);
  const sessionStartTimeRef = useRef<number>(Date.now());

  const generateQr = async (showLoading: boolean = true) => {
    if (showLoading) {
      setIsLoading(true);
    }
    setError(null);
    try {
      const res = await api.post('/auth/qr/generate');
      const data = res.data;
      setQrToken(data.qrToken);
      setQrData(data.qrData);

      // Connect socket & subscribe to QR room
      socketService.connect();
      socketService.subscribeQr(data.qrToken);
    } catch (err: any) {
      setError('Gagal memuat kode QR. Pastikan server aktif.');
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  };

  const handleManualReload = () => {
    sessionStartTimeRef.current = Date.now();
    setIsExpired(false);
    generateQr(true);
  };

  // Initial load
  useEffect(() => {
    sessionStartTimeRef.current = Date.now();
    setIsExpired(false);
    generateQr(true);

    // Auto-refresh interval: refresh QR code every 50s until 5 minutes idle timeout
    autoRefreshTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - sessionStartTimeRef.current;
      if (elapsed >= FIVE_MINUTES_MS) {
        setIsExpired(true);
      } else {
        // Silently generate a fresh QR token in background
        generateQr(false);
      }
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      if (autoRefreshTimerRef.current) clearInterval(autoRefreshTimerRef.current);
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  // Stop auto-refresh when expired or linked
  useEffect(() => {
    if (isExpired || isLinked) {
      if (autoRefreshTimerRef.current) clearInterval(autoRefreshTimerRef.current);
      if (pollingRef.current) clearInterval(pollingRef.current);
    }
  }, [isExpired, isLinked]);

  // Listen for socket event `qr:authenticated`
  useEffect(() => {
    const socket = socketService.getSocket();
    if (!socket || !qrToken) return;

    const handleAuthenticated = (data: any) => {
      setIsLinked(true);
      if (autoRefreshTimerRef.current) clearInterval(autoRefreshTimerRef.current);
      if (pollingRef.current) clearInterval(pollingRef.current);
      setTimeout(() => {
        loginWithTokens(
          { accessToken: data.accessToken, refreshToken: data.refreshToken },
          data.user,
          persist
        );
      }, 600);
    };

    socket.on('qr:authenticated', handleAuthenticated);

    // Fallback polling every 2.5s
    if (pollingRef.current) clearInterval(pollingRef.current);
    pollingRef.current = setInterval(async () => {
      if (isExpired || isLinked) return;
      try {
        const res = await api.get(`/auth/qr/status/${qrToken}`);
        if (res.data?.status === 'APPROVED' && res.data.accessToken) {
          handleAuthenticated(res.data);
        } else if (res.data?.status === 'EXPIRED') {
          // If server expired it early, silently refresh if still within 5 min
          const elapsed = Date.now() - sessionStartTimeRef.current;
          if (elapsed >= FIVE_MINUTES_MS) {
            setIsExpired(true);
          } else {
            generateQr(false);
          }
        }
      } catch (e) {
        // Ignore
      }
    }, 2500);

    return () => {
      socket.off('qr:authenticated', handleAuthenticated);
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [qrToken, isExpired, isLinked]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      {/* Flat White QR Container with Center App Logo */}
      <div
        style={{
          position: 'relative',
          padding: '16px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          border: '1px solid var(--border-strong)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '264px',
          height: '264px',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {isLoading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: '#64748B' }}>
            <RefreshCw className="animate-spin" size={36} color="var(--primary)" />
            <span style={{ marginTop: '12px', fontSize: '13px', fontWeight: 500 }}>Membuat kode QR...</span>
          </div>
        ) : isLinked ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--success)' }}>
            <CheckCircle size={54} color="var(--success)" />
            <span style={{ marginTop: '12px', fontSize: '15px', fontWeight: 700, color: '#111B21' }}>Berhasil Tertaut!</span>
            <span style={{ fontSize: '12px', color: '#64748B' }}>Membuka obrolan...</span>
          </div>
        ) : qrData ? (
          <>
            <div style={{ position: 'relative', width: '232px', height: '232px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QRCodeSVG
                value={qrData}
                size={232}
                level="H"
                includeMargin={false}
                fgColor="#111B21"
                bgColor="#FFFFFF"
              />

              {/* Center App Logo Overlay (WhatsApp Web Style) */}
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: '44px',
                  height: '44px',
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.16)',
                  border: '2.5px solid #FFFFFF',
                  zIndex: 2,
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <MessageSquare size={18} fill="var(--primary-text-on)" color="transparent" />
                </div>
              </div>
            </div>

            {/* 5-Minute Expiry Overlay with Reload Button */}
            {isExpired && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  backgroundColor: 'rgba(255, 255, 255, 0.96)',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '16px',
                  textAlign: 'center',
                  zIndex: 10,
                }}
              >
                <AlertCircle size={36} color="var(--warning)" style={{ marginBottom: '8px' }} />
                <span style={{ fontSize: '14px', fontWeight: 700, color: '#111B21', marginBottom: '12px' }}>
                  Kode QR Kedaluwarsa
                </span>
                <button
                  onClick={handleManualReload}
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--primary-text-on)',
                    padding: '8px 18px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '13px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <RefreshCw size={14} /> Muat Ulang QR
                </button>
              </div>
            )}
          </>
        ) : (
          <div style={{ color: 'var(--danger)', fontSize: '13px', textAlign: 'center', padding: '12px' }}>
            {error || 'Gagal memuat QR'}
          </div>
        )}
      </div>
    </div>
  );
};
