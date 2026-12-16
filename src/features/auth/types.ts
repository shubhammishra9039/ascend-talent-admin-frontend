/** Backend `toUserDto` (backend/src/modules/auth/user.model.ts). */
export interface User {
  id: string;
  userType: 'student' | 'admin';
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  status: 'pending' | 'active' | 'blocked';
  theme: 'light' | 'dark' | 'system';
  lastLoginAt: string | null;
  createdAt: string | null;
}

export interface AccessTokenResponse {
  accessToken: string;
  accessTokenExpiresIn: number;
}

export interface LoginResponse extends AccessTokenResponse {
  user: User;
}

export interface Session {
  id: string;
  device: { platform: string; deviceName: string | null; appVersion: string | null };
  ip: string | null;
  lastUsedAt: string;
  createdAt: string | null;
  expiresAt: string;
  current: boolean;
}
