export interface User {
  id: string;
  email: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  isProfileComplete: boolean;
  lastSeenAt?: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LatestMessage {
  id: string;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  fileName: string | null;
  senderId: string;
  status: 'SENT' | 'DELIVERED' | 'READ';
  createdAt: string;
}

export interface ConversationItem {
  id: string;
  unreadCount: number;
  updatedAt: string;
  isFavorite?: boolean;
  otherUser: {
    id: string;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  latestMessage: LatestMessage | null;
}

export interface ReplyPreview {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  fileName: string | null;
}

export interface Message {
  id: string;
  clientMessageId: string | null;
  conversationId: string;
  senderId: string;
  content: string;
  replyToMessageId: string | null;
  replyTo: ReplyPreview | null;
  mediaUrl: string | null;
  mediaType: string | null;
  mediaObjectKey?: string | null;
  fileSize: number | null;
  fileName: string | null;
  isEdited: boolean;
  editedAt: string | null;
  isStarred?: boolean;
  status: 'SENT' | 'DELIVERED' | 'READ';
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface StarredMessageItem {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  otherUserId?: string;
  otherUserName?: string;
  otherUserAvatarUrl?: string | null;
  content: string;
  mediaType?: string | null;
  mediaUrl?: string | null;
  fileName?: string | null;
  createdAt: string;
  starredAt: string;
  isStarred?: boolean;
}

export interface DeviceSession {
  id: string;
  deviceName: string;
  deviceType: string;
  ipAddress: string | null;
  userAgent: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
}

export interface UserSummary {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  email?: string | null;
  lastSeenAt?: string | null;
}
