import type { UserRole } from '@petfinder/shared';

/** Identidad adjunta por JwtStrategy a `request.user`. */
export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
}

/** Payload firmado en el access token. */
export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  type?: string;
  jti?: string;
  iat?: number;
  exp?: number;
}

/** Payload firmado en el refresh token. */
export interface RefreshPayload extends JwtPayload {
  type: 'refresh';
  jti: string;
}
