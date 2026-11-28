import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type SightingStatus } from '@prisma/client';
import type {
  CreateSightingInput,
  Paginated,
  SightingDto,
} from '@petfinder/shared';
import { normalizeEmail, nullableText, toSightingDto } from '../../common/mappers';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface SightingListOptions {
  petId?: string;
  status?: SightingStatus;
  page: number;
  limit: number;
}

@Injectable()
export class SightingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(
    input: CreateSightingInput,
    user?: AuthenticatedUser,
  ): Promise<SightingDto> {
    let petId: string | undefined;
    let speciesFromPet: Prisma.SightingCreateInput['species'] = undefined;

    if (input.petId) {
      const pet = await this.prisma.pet.findUnique({
        where: { id: input.petId },
        select: { id: true, type: true },
      });
      if (!pet) throw new NotFoundException('La mascota indicada no existe');
      petId = pet.id;
      speciesFromPet = pet.type;
    }

    const data: Prisma.SightingCreateInput = {
      pet: petId ? { connect: { id: petId } } : undefined,
      reporter: user ? { connect: { id: user.id } } : undefined,
      reporterName: input.reporterName,
      reporterPhone: nullableText(input.reporterPhone) ?? null,
      reporterEmail: normalizeEmail(input.reporterEmail),
      species: input.species ?? speciesFromPet,
      color: nullableText(input.color) ?? null,
      description: input.description,
      latitude: input.latitude ?? null,
      longitude: input.longitude ?? null,
      city: nullableText(input.city) ?? null,
      zone: nullableText(input.zone) ?? null,
      seenAt: new Date(input.seenAt),
      photoUrl: nullableText(input.photoUrl) ?? null,
      status: 'PENDIENTE',
    };

    const sighting = await this.prisma.sighting.create({ data });
    const dto = toSightingDto(sighting);

    if (petId) await this.notifications.notifyNewSighting(petId, dto);
    return dto;
  }

  async list(options: SightingListOptions): Promise<Paginated<SightingDto>> {
    const where: Prisma.SightingWhereInput = {};
    if (options.petId) where.petId = options.petId;
    if (options.status) where.status = options.status;

    const [items, total] = await Promise.all([
      this.prisma.sighting.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
      }),
      this.prisma.sighting.count({ where }),
    ]);

    return {
      items: items.map(toSightingDto),
      meta: {
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  }

  async updateStatus(
    id: string,
    status: SightingStatus,
    user: AuthenticatedUser,
  ): Promise<SightingDto> {
    const sighting = await this.prisma.sighting.findUnique({
      where: { id },
      include: { pet: { select: { id: true, ownerId: true } } },
    });
    if (!sighting) throw new NotFoundException('Avistamiento no encontrado');

    const isAdmin = user.role === 'ADMIN';
    const isOwner = Boolean(sighting.pet && sighting.pet.ownerId === user.id);
    if (!isAdmin && !isOwner) {
      throw new ForbiddenException('No tienes permisos para modificar este avistamiento');
    }

    const statusChanged = sighting.status !== status;
    const updated = await this.prisma.sighting.update({ where: { id }, data: { status } });

    if (updated.reporterId && statusChanged) {
      await this.notifications.createForUser(
        updated.reporterId,
        'STATUS_CHANGED',
        'Actualización de tu avistamiento',
        `Tu avistamiento pasó a estado ${status}.`,
        updated.petId ?? undefined,
        { sightingId: updated.id, status },
      );
    }

    return toSightingDto(updated);
  }

  /** Verifica que un avistamiento pertenezca a una mascota concreta. */
  async assertSightingBelongsToPet(sightingId: string, petId: string): Promise<void> {
    const sighting = await this.prisma.sighting.findUnique({
      where: { id: sightingId },
      select: { petId: true },
    });
    if (!sighting || sighting.petId !== petId) {
      throw new BadRequestException('El avistamiento no pertenece a la mascota indicada');
    }
  }
}
