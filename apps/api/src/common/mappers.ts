import { Prisma, type Message, type Notification, type Sighting, type User } from '@prisma/client';
import type {
  MessageDto,
  NotificationDto,
  PetDto,
  SightingDto,
  UserDto,
} from '@petfinder/shared';

export type PetWithOwner = Prisma.PetGetPayload<{ include: { owner: true } }>;

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    role: user.role,
    emailVerifiedAt: user.emailVerifiedAt ? user.emailVerifiedAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

function jsonToStringArray(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) return [];
  const items = value as unknown[];
  return items.filter((item): item is string => typeof item === 'string');
}

function jsonToRecord(value: Prisma.JsonValue | null): Record<string, unknown> | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as unknown as Record<string, unknown>;
}

export function toPetDto(pet: PetWithOwner, sightingCount?: number): PetDto {
  return {
    id: pet.id,
    slug: pet.slug,
    name: pet.name,
    type: pet.type,
    breed: pet.breed,
    size: pet.size,
    color: pet.color,
    characteristics: pet.characteristics,
    sex: pet.sex,
    age: pet.age,
    mainPhotoUrl: pet.mainPhotoUrl,
    additionalPhotoUrls: jsonToStringArray(pet.additionalPhotoUrls),
    lostAt: pet.lostAt.toISOString(),
    approximateTime: pet.approximateTime,
    country: pet.country,
    department: pet.department,
    city: pet.city,
    zone: pet.zone,
    latitude: pet.latitude.toNumber(),
    longitude: pet.longitude.toNumber(),
    description: pet.description,
    contactName: pet.contactName,
    contactPhone: pet.contactPhone,
    contactEmail: pet.contactEmail,
    rewardAmount: pet.rewardAmount === null ? null : pet.rewardAmount.toNumber(),
    rewardCurrency: pet.rewardCurrency,
    status: pet.status,
    views: pet.views,
    owner: {
      id: pet.owner.id,
      name: pet.owner.name,
      avatarUrl: pet.owner.avatarUrl,
    },
    ...(sightingCount === undefined ? {} : { sightingCount }),
    createdAt: pet.createdAt.toISOString(),
    updatedAt: pet.updatedAt.toISOString(),
  };
}

function nullableDecimal(value: Prisma.Decimal | null): number | null {
  return value === null ? null : value.toNumber();
}

export function toSightingDto(sighting: Sighting): SightingDto {
  return {
    id: sighting.id,
    petId: sighting.petId,
    reporterName: sighting.reporterName,
    reporterPhone: sighting.reporterPhone,
    reporterEmail: sighting.reporterEmail,
    species: sighting.species,
    color: sighting.color,
    description: sighting.description,
    latitude: nullableDecimal(sighting.latitude),
    longitude: nullableDecimal(sighting.longitude),
    city: sighting.city,
    zone: sighting.zone,
    seenAt: sighting.seenAt.toISOString(),
    photoUrl: sighting.photoUrl,
    status: sighting.status,
    createdAt: sighting.createdAt.toISOString(),
  };
}

export function toMessageDto(message: Message): MessageDto {
  return {
    id: message.id,
    petId: message.petId,
    sightingId: message.sightingId,
    senderId: message.senderId,
    senderName: message.senderName,
    senderEmail: message.senderEmail,
    senderPhone: message.senderPhone,
    body: message.body,
    isFromOwner: message.isFromOwner,
    createdAt: message.createdAt.toISOString(),
  };
}

export function toNotificationDto(notification: Notification): NotificationDto {
  return {
    id: notification.id,
    type: notification.type as NotificationDto['type'],
    title: notification.title,
    body: notification.body,
    data: jsonToRecord(notification.data),
    isRead: notification.isRead,
    createdAt: notification.createdAt.toISOString(),
  };
}

/** Normaliza textos opcionales: cadena vacía se persiste como NULL. */
export function nullableText(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  return value.trim() === '' ? null : value.trim();
}

export function normalizeEmail(value: string | null | undefined): string | null {
  if (!value || value.trim() === '') return null;
  return value.trim().toLowerCase();
}
