import { io, Socket } from 'socket.io-client';
import { getAccessToken } from './tokenStorage';

const RAW_API_URL = import.meta.env.VITE_API_URL || 'https://api.miyubi.my.id/';
const SOCKET_URL = RAW_API_URL.replace(/\/api\/?$/, '');

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<Function>> = new Map();
  private activeConversationId: string | null = null;
  private heartbeatTimer: any = null;

  constructor() {
    if (typeof window !== 'undefined') {
      // Reconnect immediately when user returns to tab
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.ensureConnected();
        }
      });
      window.addEventListener('focus', () => {
        this.ensureConnected();
      });
      window.addEventListener('online', () => {
        this.ensureConnected();
      });
      window.addEventListener('pageshow', () => {
        this.ensureConnected();
      });

      // Start periodic keepalive heartbeat ping
      this.startHeartbeat();
    }
  }

  private startHeartbeat() {
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = setInterval(() => {
      if (this.socket && this.socket.connected) {
        this.socket.emit('ping');
      } else {
        const token = getAccessToken();
        if (token) {
          this.connect(token);
        }
      }
    }, 12000);
  }

  ensureConnected() {
    const token = getAccessToken();
    if (!token) return;

    if (!this.socket || !this.socket.connected) {
      console.log('[Socket] Tab resumed/focused, ensuring active connection...');
      this.connect(token);
    }
  }

  connect(token?: string): Socket {
    const rawToken = token || getAccessToken() || '';
    const cleanToken = rawToken.replace(/^Bearer\s+/i, '').trim();

    if (this.socket && this.socket.connected) {
      return this.socket;
    }

    if (this.socket) {
      this.socket.disconnect();
    }

    this.socket = io(SOCKET_URL, {
      auth: {
        token: cleanToken,
      },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
      timeout: 20000,
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      console.log('[Socket] Connected successfully with ID:', this.socket?.id);
      // Re-join active conversation if set
      if (this.activeConversationId) {
        this.socket?.emit('conversation:join', { conversationId: this.activeConversationId });
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      if (reason === 'io server disconnect' || reason === 'transport close') {
        // Auto reconnect on unexpected transport drops
        const currentToken = getAccessToken();
        if (currentToken) {
          setTimeout(() => this.connect(currentToken), 1000);
        }
      }
    });

    this.socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
    });

    // Wire all registered listeners to the new socket instance
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach((cb) => {
        this.socket?.on(event, cb as any);
      });
    });

    return this.socket;
  }

  getSocket(): Socket | null {
    if (!this.socket) {
      this.connect();
    }
    return this.socket;
  }

  on(event: string, callback: (...args: any[]) => void) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);

    if (this.socket) {
      this.socket.on(event, callback);
    }
  }

  off(event: string, callback: (...args: any[]) => void) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback);
    }
    if (this.socket) {
      this.socket.off(event, callback);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.activeConversationId = null;
  }

  subscribeQr(qrToken: string) {
    this.getSocket()?.emit('qr:subscribe', { qrToken });
  }

  joinConversation(conversationId: string) {
    this.activeConversationId = conversationId;
    this.getSocket()?.emit('conversation:join', { conversationId });
  }

  leaveConversation(conversationId: string) {
    if (this.activeConversationId === conversationId) {
      this.activeConversationId = null;
    }
    this.getSocket()?.emit('conversation:leave', { conversationId });
  }

  sendTyping(conversationId: string, isTyping: boolean) {
    if (isTyping) {
      this.getSocket()?.emit('typing:start', { conversationId });
    } else {
      this.getSocket()?.emit('typing:stop', { conversationId });
    }
  }

  markAsDelivered(messageId: string, conversationId: string) {
    this.getSocket()?.emit('message:delivered', { messageId, conversationId });
  }

  markAsRead(conversationId: string) {
    this.getSocket()?.emit('conversation:read', { conversationId });
  }

  deleteMessage(conversationId: string, messageId: string) {
    this.getSocket()?.emit('message:delete', { conversationId, messageId });
  }

  editMessage(conversationId: string, messageId: string, content: string) {
    this.getSocket()?.emit('message:edit', { conversationId, messageId, content });
  }
}

export const socketService = new SocketService();
