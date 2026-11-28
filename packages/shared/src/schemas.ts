import { z } from 'zod';
import {
  PET_SEXES,
  PET_SIZES,
  PET_STATUSES,
  PET_TYPES,
  ROLES,
  SIGHTING_STATUSES,
} from './constants';

const email = z.string().trim().toLowerCase().email('Correo electrónico inválido').max(255);
const password = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña es demasiado larga');
const phone = z
  .string()
  .trim()
  .regex(/^[+()\d\s-]{7,20}$/, 'Teléfono inválido')
  .optional()
  .or(z.literal(''));

/** Acepta URLs http(s) y rutas locales servidas por el API (/uploads/...). */
const imageUrl = z
  .string()
  .trim()
  .min(1)
  .max(2048)
  .refine((value) => /^(https?:\/\/|\/uploads\/)/i.test(value), 'URL de imagen inválida');

const optionalText = (max: number) => z.string().trim().max(max).optional().or(z.literal(''));

// ---------------------------------------------------------------------------
// Autenticación y usuarios
// ---------------------------------------------------------------------------

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'El nombre es demasiado corto').max(80),
  email,
  phone,
  password,
});

export const loginSchema = z.object({ email, password });

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ token: z.string().min(1), password });

export const verifyEmailSchema = z.object({ token: z.string().min(1) });

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone,
  avatarUrl: imageUrl.optional().or(z.literal('')),
});

export const roleSchema = z.enum(ROLES);

// ---------------------------------------------------------------------------
// Mascotas
// ---------------------------------------------------------------------------

export const createPetSchema = z.object({
  name: z.string().trim().min(1, 'Indica el nombre de la mascota').max(80),
  type: z.enum(PET_TYPES),
  breed: optionalText(80),
  size: z.enum(PET_SIZES),
  color: z.string().trim().min(1).max(80),
  characteristics: optionalText(500),
  sex: z.enum(PET_SEXES),
  age: optionalText(40),
  mainPhotoUrl: imageUrl,
  additionalPhotoUrls: z.array(imageUrl).max(5).default([]),
  lostAt: z.string().datetime({ offset: true, message: 'Fecha de desaparición inválida' }),
  approximateTime: optionalText(20),
  country: z.string().trim().min(1).max(80),
  department: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  zone: optionalText(120),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().trim().min(10, 'Describe las circunstancias (mínimo 10 caracteres)').max(2000),
  contactName: optionalText(80),
  contactPhone: optionalText(30),
  contactEmail: z.union([email, z.literal('')]).optional(),
  rewardAmount: z.number().nonnegative().max(999999999999).optional(),
  rewardCurrency: z.string().trim().length(3).default('COP'),
});

export const updatePetSchema = createPetSchema.partial().extend({
  status: z.enum(PET_STATUSES).optional(),
});

export const updatePetStatusSchema = z.object({ status: z.enum(PET_STATUSES) });

export const listPetsQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  type: z.enum(PET_TYPES).optional(),
  size: z.enum(PET_SIZES).optional(),
  status: z.enum(PET_STATUSES).default('DESAPARECIDA'),
  city: z.string().trim().max(80).optional(),
  department: z.string().trim().max(80).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(1000).default(50),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

// ---------------------------------------------------------------------------
// Avistamientos, mensajes y notificaciones
// ---------------------------------------------------------------------------

export const createSightingSchema = z
  .object({
    petId: z.string().min(1).optional(),
    reporterName: z.string().trim().min(2).max(80),
    reporterPhone: optionalText(30),
    reporterEmail: z.union([email, z.literal('')]).optional(),
    species: z.enum(PET_TYPES).optional(),
    color: optionalText(80),
    description: z.string().trim().min(10).max(2000),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    city: optionalText(80),
    zone: optionalText(120),
    seenAt: z.string().datetime({ offset: true }),
    photoUrl: imageUrl.optional().or(z.literal('')),
  })
  .refine((value) => Boolean(value.petId || value.species), {
    message: 'Indica la mascota avistada o la especie',
    path: ['petId'],
  })
  .refine((value) => Boolean(value.reporterPhone || value.reporterEmail), {
    message: 'Deja al menos un medio de contacto',
    path: ['reporterPhone'],
  })
  .refine((value) => (value.latitude === undefined) === (value.longitude === undefined), {
    message: 'La latitud y longitud deben ir juntas',
    path: ['latitude'],
  });

export const updateSightingStatusSchema = z.object({ status: z.enum(SIGHTING_STATUSES) });

export const listSightingsQuerySchema = z.object({
  petId: z.string().min(1).optional(),
  status: z.enum(SIGHTING_STATUSES).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export const createMessageSchema = z
  .object({
    petId: z.string().min(1),
    sightingId: z.string().min(1).optional(),
    body: z.string().trim().min(1).max(2000),
    senderName: z.string().trim().min(2).max(80).optional(),
    senderEmail: z.union([email, z.literal('')]).optional(),
    senderPhone: optionalText(30),
  })
  .refine((value) => Boolean(value.senderName || value.senderEmail || value.senderPhone), {
    message: 'Indica al menos un dato de contacto',
    path: ['senderName'],
  });

export const listMessagesQuerySchema = z.object({
  petId: z.string().min(1).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(50),
});

export const markNotificationReadSchema = z.object({ isRead: z.boolean().default(true) });
