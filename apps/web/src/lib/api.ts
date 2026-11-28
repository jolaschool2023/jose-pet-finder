import type {
  AuthResponse,
  CreateMessageInput,
  CreatePetInput,
  CreateSightingInput,
  ListPetsQuery,
  LoginInput,
  MessageDto,
  NotificationDto,
  Paginated,
  PetDto,
  PetStatus,
  RegisterInput,
  SightingDto,
  SightingStatus,
  updatePetSchema,
  UpdateProfileInput,
  UserDto,
} from '@petfinder/shared';
import type { z } from 'zod';
import { apiFetch, toQueryString } from './api-client';
import { getTokens } from './tokens';

export type ListPetsParams = {
  q?: string;
  type?: ListPetsQuery['type'];
  size?: ListPetsQuery['size'];
  status?: ListPetsQuery['status'];
  city?: string;
  department?: string;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  page?: number;
  limit?: number;
};

export type ListSightingsParams = {
  petId?: string;
  status?: SightingStatus;
  page?: number;
  limit?: number;
};

export type PageParams = { page?: number; limit?: number };

export interface UploadResult {
  url: string;
}

export const authApi = {
  register: (input: RegisterInput) =>
    apiFetch<AuthResponse>('/auth/register', { method: 'POST', body: input, auth: false }),
  login: (input: LoginInput) =>
    apiFetch<AuthResponse>('/auth/login', { method: 'POST', body: input, auth: false }),
  refresh: (refreshToken: string) =>
    apiFetch<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    }),
  logout: () => {
    const refreshToken = getTokens()?.refreshToken;
    if (!refreshToken) return Promise.resolve();
    return apiFetch<void>('/auth/logout', { method: 'POST', body: { refreshToken } });
  },
  verifyEmail: (token: string) =>
    apiFetch<{ message: string }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
      auth: false,
    }),
  forgotPassword: (email: string) =>
    apiFetch<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: { email },
      auth: false,
    }),
  resetPassword: (token: string, password: string) =>
    apiFetch<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: { token, password },
      auth: false,
    }),
  me: () => apiFetch<UserDto>('/auth/me'),
};

export const usersApi = {
  getMe: () => apiFetch<UserDto>('/users/me'),
  updateMe: (input: UpdateProfileInput) =>
    apiFetch<UserDto>('/users/me', { method: 'PATCH', body: input }),
  getMyPosts: (params: PageParams = {}) =>
    apiFetch<Paginated<PetDto>>(`/users/me/posts${toQueryString(params)}`),
  getMySightings: (params: PageParams = {}) =>
    apiFetch<Paginated<SightingDto>>(`/users/me/sightings${toQueryString(params)}`),
};

export const petsApi = {
  list: (params: ListPetsParams = {}) =>
    apiFetch<Paginated<PetDto>>(`/pets${toQueryString(params)}`, { auth: false }),
  getBySlug: (slug: string) => apiFetch<PetDto>(`/pets/${encodeURIComponent(slug)}`, { auth: false }),
  create: (input: CreatePetInput) => apiFetch<PetDto>('/pets', { method: 'POST', body: input }),
  update: (id: string, input: z.input<typeof updatePetSchema>) =>
    apiFetch<PetDto>(`/pets/${encodeURIComponent(id)}`, { method: 'PATCH', body: input }),
  updateStatus: (id: string, status: PetStatus) =>
    apiFetch<PetDto>(`/pets/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
  remove: (id: string) =>
    apiFetch<void>(`/pets/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const sightingsApi = {
  list: (params: ListSightingsParams = {}) =>
    apiFetch<Paginated<SightingDto>>(`/sightings${toQueryString(params)}`, { auth: false }),
  create: (input: CreateSightingInput) =>
    apiFetch<SightingDto>('/sightings', { method: 'POST', body: input, auth: false }),
  updateStatus: (id: string, status: SightingStatus) =>
    apiFetch<SightingDto>(`/sightings/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

export const messagesApi = {
  list: (petId?: string) =>
    apiFetch<MessageDto[] | Paginated<MessageDto>>(`/messages${toQueryString({ petId })}`, {
      auth: false,
    }),
  create: (input: CreateMessageInput) =>
    apiFetch<MessageDto>('/messages', { method: 'POST', body: input, auth: false }),
};

export function normalizeMessages(data: MessageDto[] | Paginated<MessageDto> | undefined): MessageDto[] {
  if (!data) return [];
  return Array.isArray(data) ? data : data.items;
}

export const notificationsApi = {
  list: () => apiFetch<Paginated<NotificationDto>>('/notifications'),
  markRead: (id: string) =>
    apiFetch<NotificationDto>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      body: { isRead: true },
    }),
};

export const uploadsApi = {
  uploadImage: (file: File): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<UploadResult>('/uploads', { method: 'POST', body: formData });
  },
};
