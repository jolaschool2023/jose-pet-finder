import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  CreateMessageInput,
  MessageDto,
  Paginated,
} from '@petfinder/shared';
import { normalizeEmail, nullableText, toMessageDto } from '../../common/mappers';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SightingsService } from '../sightings/sightings.service';

export interface MessageListOptions {
  petId?: string;
  page: number;
  limit: number;
}

@Injectable()
export class MessagesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly sightings: SightingsService,
  ) {}

  async create(input: CreateMessageInput, user?: AuthenticatedUser): Promise<MessageDto> {
    const pet = await this.prisma.pet.findUnique({
      where: { id: input.petId },
      select: { id: true, ownerId: true },
    });
    if (!pet) throw new NotFoundException('La mascota indicada no existe');

    if (input.sightingId) {
      await this.sightings.assertSightingBelongsToPet(input.sightingId, pet.id);
    }

    const isFromOwner = Boolean(user && user.id === pet.ownerId);
    const senderName = nullableText(input.senderName) ?? user?.name ?? null;
    const senderEmail = normalizeEmail(input.senderEmail) ?? user?.email ?? null;
    const senderPhone = nullableText(input.senderPhone) ?? user?.phone ?? null;

    const data: Prisma.MessageCreateInput = {
      pet: { connect: { id: pet.id } },
      sighting: input.sightingId ? { connect: { id: input.sightingId } } : undefined,
      sender: user ? { connect: { id: user.id } } : undefined,
      senderName,
      senderEmail,
      senderPhone,
      body: input.body,
      isFromOwner,
    };

    const message = await this.prisma.message.create({ data });
    const dto = toMessageDto(message);

    const recipients = await this.recipientsFor(pet.id, pet.ownerId, isFromOwner, message.senderId, input.sightingId);
    await this.notifications.notifyNewMessage(pet.id, dto, recipients);

    return dto;
  }

  async list(options: MessageListOptions, user: AuthenticatedUser): Promise<Paginated<MessageDto>> {
    const where: Prisma.MessageWhereInput = {};

    if (options.petId) {
      where.petId = options.petId;

      if (user.role !== 'ADMIN') {
        const pet = await this.prisma.pet.findUnique({
          where: { id: options.petId },
          select: { ownerId: true },
        });
        if (!pet) throw new NotFoundException('La mascota indicada no existe');
        if (pet.ownerId !== user.id) where.senderId = user.id;
      }
    } else if (user.role !== 'ADMIN') {
      where.OR = [{ senderId: user.id }, { pet: { ownerId: user.id } }];
    }

    const [items, total] = await Promise.all([
      this.prisma.message.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (options.page - 1) * options.limit,
        take: options.limit,
      }),
      this.prisma.message.count({ where }),
    ]);

    return {
      items: items.map(toMessageDto),
      meta: {
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      },
    };
  }

  private async recipientsFor(
    petId: string,
    ownerId: string,
    isFromOwner: boolean,
    senderId: string | null,
    sightingId?: string,
  ): Promise<Set<string>> {
    const recipients = new Set<string>();

    if (!isFromOwner) {
      if (ownerId && ownerId !== senderId) recipients.add(ownerId);
      return recipients;
    }

    if (sightingId) {
      const sighting = await this.prisma.sighting.findUnique({
        where: { id: sightingId },
        select: { reporterId: true },
      });
      if (sighting?.reporterId && sighting.reporterId !== senderId) {
        recipients.add(sighting.reporterId);
      }
    }

    const reporters = await this.prisma.sighting.findMany({
      where: { petId, reporterId: { not: null } },
      select: { reporterId: true },
    });
    for (const reporter of reporters) {
      if (reporter.reporterId && reporter.reporterId !== senderId) {
        recipients.add(reporter.reporterId);
      }
    }

    return recipients;
  }
}
