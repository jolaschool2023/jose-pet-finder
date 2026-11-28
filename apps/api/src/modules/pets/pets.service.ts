import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, type PetStatus } from '@prisma/client';
import { randomUUID } from 'crypto';
import type {
  CreatePetInput,
  ListPetsQuery,
  Paginated,
  PetDto,
  SightingDto,
  UpdatePetInput,
} from '@petfinder/shared';
import { nullableText, toPetDto } from '../../common/mappers';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SightingsService, type SightingListOptions } from '../sightings/sightings.service';

const EARTH_RADIUS_KM = 6371;

function slugify(name: string): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

  return `${base || 'mascota'}-${randomUUID().replace(/-/g, '').slice(0, 8)}`;
}

@Injectable()
export class PetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly sightings: SightingsService,
  ) {}

  async list(query: ListPetsQuery): Promise<Paginated<PetDto>> {
    const where: Prisma.PetWhereInput = { status: query.status };

    if (query.q) {
      where.OR = [
        { name: { contains: query.q } },
        { breed: { contains: query.q } },
        { color: { contains: query.q } },
        { description: { contains: query.q } },
      ];
    }
    if (query.type) where.type = query.type;
    if (query.size) where.size = query.size;
    if (query.city) where.city = { contains: query.city };
    if (query.department) where.department = { contains: query.department };

    if (query.latitude !== undefined && query.longitude !== undefined) {
      const nearby = await this.nearbyPetIds(query.latitude, query.longitude, query.radiusKm);
      if (nearby.length === 0) {
        return {
          items: [],
          meta: {
            total: 0,
            page: query.page,
            limit: query.limit,
            totalPages: 1,
          },
        };
      }
      where.id = { in: nearby };
    }

    const [items, total] = await Promise.all([
      this.prisma.pet.findMany({
        where,
        include: { owner: true, _count: { select: { sightings: true } } },
        orderBy: { lostAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.pet.count({ where }),
    ]);

    return {
      items: items.map((pet) => toPetDto(pet, pet._count.sightings)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  }

  async findBySlug(slug: string): Promise<PetDto> {
    const pet = await this.prisma.pet.findUnique({ where: { slug } });
    if (!pet) throw new NotFoundException('Mascota no encontrada');

    const updated = await this.prisma.pet.update({
      where: { id: pet.id },
      data: { views: { increment: 1 } },
      include: { owner: true, _count: { select: { sightings: true } } },
    });

    return toPetDto(updated, updated._count.sightings);
  }

  async create(input: CreatePetInput, user: AuthenticatedUser): Promise<PetDto> {
    const data: Prisma.PetCreateInput = {
      owner: { connect: { id: user.id } },
      slug: slugify(input.name),
      name: input.name,
      type: input.type,
      breed: nullableText(input.breed) ?? null,
      size: input.size,
      color: input.color,
      characteristics: nullableText(input.characteristics) ?? null,
      sex: input.sex,
      age: nullableText(input.age) ?? null,
      mainPhotoUrl: input.mainPhotoUrl,
      additionalPhotoUrls: input.additionalPhotoUrls as unknown as Prisma.InputJsonValue,
      lostAt: new Date(input.lostAt),
      approximateTime: nullableText(input.approximateTime) ?? null,
      country: input.country,
      department: input.department,
      city: input.city,
      zone: nullableText(input.zone) ?? null,
      latitude: input.latitude,
      longitude: input.longitude,
      description: input.description,
      contactName: nullableText(input.contactName) ?? null,
      contactPhone: nullableText(input.contactPhone) ?? null,
      contactEmail: nullableText(input.contactEmail) ?? null,
      rewardAmount: input.rewardAmount ?? null,
      rewardCurrency: nullableText(input.rewardCurrency) ?? null,
      status: 'DESAPARECIDA',
    };

    const pet = await this.prisma.pet.create({
      data,
      include: { owner: true, _count: { select: { sightings: true } } },
    });

    return toPetDto(pet, pet._count.sightings);
  }

  async update(id: string, input: UpdatePetInput, user: AuthenticatedUser): Promise<PetDto> {
    const pet = await this.findRaw(id);
    this.assertCanManage(pet.ownerId, user);

    const { status, ...fields } = input;
    const data = this.buildUpdateData(fields);
    const updated = await this.prisma.pet.update({
      where: { id },
      data,
      include: { owner: true, _count: { select: { sightings: true } } },
    });

    if (status && status !== pet.status) {
      await this.notifyStatusChange(updated.id, updated.ownerId, status);
    }

    return toPetDto(updated, updated._count.sightings);
  }

  async changeStatus(id: string, status: PetStatus, user: AuthenticatedUser): Promise<PetDto> {
    const pet = await this.findRaw(id);
    this.assertCanManage(pet.ownerId, user);

    const updated = await this.prisma.pet.update({
      where: { id },
      data: { status },
      include: { owner: true, _count: { select: { sightings: true } } },
    });

    if (status !== pet.status) {
      await this.notifyStatusChange(updated.id, updated.ownerId, status);
    }

    return toPetDto(updated, updated._count.sightings);
  }

  /**
   * Borrado físico: al eliminar la mascota se eliminan sus mensajes (CASCADE) y
   * se desvinculan avistamientos/notificaciones (SET NULL). Para un cierre
   * conservando historial, usar PATCH /pets/:id/status con status=CERRADA.
   */
  async remove(id: string, user: AuthenticatedUser): Promise<void> {
    const pet = await this.findRaw(id);
    this.assertCanManage(pet.ownerId, user);
    await this.prisma.pet.delete({ where: { id } });
  }

  async listSightingsForPet(
    id: string,
    user: AuthenticatedUser,
    options: Omit<SightingListOptions, 'petId'>,
  ): Promise<Paginated<SightingDto>> {
    const pet = await this.findRaw(id);
    this.assertCanManage(pet.ownerId, user);
    return this.sightings.list({ ...options, petId: id });
  }

  private async findRaw(id: string): Promise<{ id: string; ownerId: string; status: PetStatus }> {
    const pet = await this.prisma.pet.findUnique({
      where: { id },
      select: { id: true, ownerId: true, status: true },
    });
    if (!pet) throw new NotFoundException('Mascota no encontrada');
    return pet;
  }

  private assertCanManage(ownerId: string, user: AuthenticatedUser): void {
    if (user.role !== 'ADMIN' && ownerId !== user.id) {
      throw new ForbiddenException('No tienes permisos para modificar esta mascota');
    }
  }

  private async notifyStatusChange(
    petId: string,
    ownerId: string,
    status: PetStatus,
  ): Promise<void> {
    await this.notifications.notifyCaseStatusChanged(petId, ownerId, status);
  }

  private buildUpdateData(input: Omit<UpdatePetInput, 'status'>): Prisma.PetUpdateInput {
    const data: Prisma.PetUpdateInput = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.type !== undefined) data.type = input.type;
    if (input.breed !== undefined) data.breed = nullableText(input.breed);
    if (input.size !== undefined) data.size = input.size;
    if (input.color !== undefined) data.color = input.color;
    if (input.characteristics !== undefined) {
      data.characteristics = nullableText(input.characteristics);
    }
    if (input.sex !== undefined) data.sex = input.sex;
    if (input.age !== undefined) data.age = nullableText(input.age);
    if (input.mainPhotoUrl !== undefined) data.mainPhotoUrl = input.mainPhotoUrl;
    if (input.additionalPhotoUrls !== undefined) {
      data.additionalPhotoUrls = input.additionalPhotoUrls as unknown as Prisma.InputJsonValue;
    }
    if (input.lostAt !== undefined) data.lostAt = new Date(input.lostAt);
    if (input.approximateTime !== undefined) {
      data.approximateTime = nullableText(input.approximateTime);
    }
    if (input.country !== undefined) data.country = input.country;
    if (input.department !== undefined) data.department = input.department;
    if (input.city !== undefined) data.city = input.city;
    if (input.zone !== undefined) data.zone = nullableText(input.zone);
    if (input.latitude !== undefined) data.latitude = input.latitude;
    if (input.longitude !== undefined) data.longitude = input.longitude;
    if (input.description !== undefined) data.description = input.description;
    if (input.contactName !== undefined) data.contactName = nullableText(input.contactName);
    if (input.contactPhone !== undefined) data.contactPhone = nullableText(input.contactPhone);
    if (input.contactEmail !== undefined) data.contactEmail = nullableText(input.contactEmail);
    if (input.rewardAmount !== undefined) data.rewardAmount = input.rewardAmount;
    if (input.rewardCurrency !== undefined) data.rewardCurrency = nullableText(input.rewardCurrency);

    return data;
  }

  private async nearbyPetIds(
    latitude: number,
    longitude: number,
    radiusKm: number,
  ): Promise<string[]> {
    const rows = await this.prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id
      FROM Pet
      WHERE (
        ${EARTH_RADIUS_KM} * ACOS(
          LEAST(1, GREATEST(-1,
            COS(RADIANS(${latitude})) * COS(RADIANS(latitude)) *
            COS(RADIANS(longitude) - RADIANS(${longitude})) +
            SIN(RADIANS(${latitude})) * SIN(RADIANS(latitude))
          ))
        )
      ) <= ${radiusKm}
    `;

    return rows.map((row) => row.id);
  }
}
