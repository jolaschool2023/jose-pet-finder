import type { z } from 'zod';
import type {
  createMessageSchema,
  createPetSchema,
  createSightingSchema,
  forgotPasswordSchema,
  listPetsQuerySchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updatePetSchema,
  updateProfileSchema,
} from './schemas';

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CreatePetInput = z.infer<typeof createPetSchema>;
export type UpdatePetInput = z.infer<typeof updatePetSchema>;
export type ListPetsQuery = z.infer<typeof listPetsQuerySchema>;
export type CreateSightingInput = z.infer<typeof createSightingSchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;

export type UserRole = 'USER' | 'ADMIN';
export type PetType = 'PERRO' | 'GATO' | 'OTRO';
export type PetSize = 'PEQUENO' | 'MEDIANO' | 'GRANDE';
export type PetSex = 'MACHO' | 'HEMBRA' | 'DESCONOCIDO';
export type PetStatus = 'DESAPARECIDA' | 'ENCONTRADA' | 'CERRADA';
export type SightingStatus = 'PENDIENTE' | 'CONFIRMADO' | 'DESCARTADO';

export interface UserDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  role: UserRole;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface PetDto {
  id: string;
  slug: string;
  name: string;
  type: PetType;
  breed: string | null;
  size: PetSize;
  color: string;
  characteristics: string | null;
  sex: PetSex;
  age: string | null;
  mainPhotoUrl: string;
  additionalPhotoUrls: string[];
  lostAt: string;
  approximateTime: string | null;
  country: string;
  department: string;
  city: string;
  zone: string | null;
  latitude: number;
  longitude: number;
  description: string;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  rewardAmount: number | null;
  rewardCurrency: string | null;
  status: PetStatus;
  views: number;
  owner: Pick<UserDto, 'id' | 'name' | 'avatarUrl'>;
  sightingCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SightingDto {
  id: string;
  petId: string | null;
  reporterName: string;
  reporterPhone: string | null;
  reporterEmail: string | null;
  species: PetType | null;
  color: string | null;
  description: string;
  latitude: number | null;
  longitude: number | null;
  city: string | null;
  zone: string | null;
  seenAt: string;
  photoUrl: string | null;
  status: SightingStatus;
  createdAt: string;
}

export interface MessageDto {
  id: string;
  petId: string;
  sightingId: string | null;
  senderId: string | null;
  senderName: string | null;
  senderEmail: string | null;
  senderPhone: string | null;
  body: string;
  isFromOwner: boolean;
  createdAt: string;
}

export interface NotificationDto {
  id: string;
  type: 'NEW_SIGHTING' | 'NEW_MESSAGE' | 'STATUS_CHANGED' | 'CASE_CLOSED';
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export interface AuthResponse {
  user: UserDto;
  accessToken: string;
  refreshToken: string;
}
