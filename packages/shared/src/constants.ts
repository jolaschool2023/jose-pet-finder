/**
 * Enums y etiquetas compartidos entre el API y la web.
 * Los valores coinciden con los enum de Prisma para evitar conversiones.
 */

export const ROLES = ['USER', 'ADMIN'] as const;
export const PET_TYPES = ['PERRO', 'GATO', 'OTRO'] as const;
export const PET_SIZES = ['PEQUENO', 'MEDIANO', 'GRANDE'] as const;
export const PET_SEXES = ['MACHO', 'HEMBRA', 'DESCONOCIDO'] as const;
export const PET_STATUSES = ['DESAPARECIDA', 'ENCONTRADA', 'CERRADA'] as const;
export const SIGHTING_STATUSES = ['PENDIENTE', 'CONFIRMADO', 'DESCARTADO'] as const;

export const ROLE_LABELS: Record<(typeof ROLES)[number], string> = {
  USER: 'Usuario',
  ADMIN: 'Administrador',
};

export const PET_TYPE_LABELS: Record<(typeof PET_TYPES)[number], string> = {
  PERRO: 'Perro',
  GATO: 'Gato',
  OTRO: 'Otro',
};

export const PET_SIZE_LABELS: Record<(typeof PET_SIZES)[number], string> = {
  PEQUENO: 'Pequeño',
  MEDIANO: 'Mediano',
  GRANDE: 'Grande',
};

export const PET_SEX_LABELS: Record<(typeof PET_SEXES)[number], string> = {
  MACHO: 'Macho',
  HEMBRA: 'Hembra',
  DESCONOCIDO: 'Desconocido',
};

export const PET_STATUS_LABELS: Record<(typeof PET_STATUSES)[number], string> = {
  DESAPARECIDA: 'Desaparecida',
  ENCONTRADA: 'Encontrada',
  CERRADA: 'Cerrada',
};

export const SIGHTING_STATUS_LABELS: Record<(typeof SIGHTING_STATUSES)[number], string> = {
  PENDIENTE: 'Pendiente',
  CONFIRMADO: 'Confirmado',
  DESCARTADO: 'Descartado',
};

export const UPLOAD_LIMITS = {
  maxFileSizeBytes: 5 * 1024 * 1024,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxImagesPerPet: 6,
} as const;

export const DEFAULT_MAP_CENTER = { latitude: 4.711, longitude: -74.0721 } as const;
