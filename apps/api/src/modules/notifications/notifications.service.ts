import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, type PetStatus } from '@prisma/client';
import type {
  MessageDto,
  NotificationDto,
  Paginated,
  SightingDto,
} from '@petfinder/shared';
import { toNotificationDto } from '../../common/mappers';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsGateway } from '../../realtime/notifications.gateway';

export type NotificationType = 'NEW_SIGHTING' | 'NEW_MESSAGE' | 'STATUS_CHANGED' | 'CASE_CLOSED';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: NotificationsGateway,
  ) {}

  async listForUser(userId: string, page: number, limit: number): Promise<Paginated<NotificationDto>> {
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);

    return {
      items: items.map(toNotificationDto),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async markRead(userId: string, id: string, isRead: boolean): Promise<NotificationDto> {
    const notification = await this.prisma.notification.findFirst({ where: { id, userId } });
    if (!notification) throw new NotFoundException('Notificación no encontrada');

    const updated = await this.prisma.notification.update({
      where: { id: notification.id },
      data: { isRead },
    });
    return toNotificationDto(updated);
  }

  async createForUser(
    userId: string,
    type: NotificationType,
    title: string,
    body: string,
    petId?: string,
    data?: Record<string, unknown>,
  ): Promise<NotificationDto> {
    const notification = await this.prisma.notification.create({
      data: {
        userId,
        petId: petId ?? null,
        type,
        title,
        body,
        data: data === undefined ? undefined : (data as unknown as Prisma.InputJsonValue),
      },
    });

    const dto = toNotificationDto(notification);
    this.realtime.notifyUser(userId, dto);
    return dto;
  }

  async notifyNewSighting(petId: string, sighting: SightingDto): Promise<void> {
    const pet = await this.prisma.pet.findUnique({ where: { id: petId }, select: { ownerId: true } });
    if (!pet) return;

    const dto = await this.createForUser(
      pet.ownerId,
      'NEW_SIGHTING',
      'Hay un nuevo avistamiento de tu mascota',
      `${sighting.reporterName} reportó un avistamiento${sighting.city ? ` en ${sighting.city}` : ''}.`,
      petId,
      { sightingId: sighting.id, petId },
    );
    this.realtime.notifyCase(petId, dto);
  }

  async notifyNewMessage(
    petId: string,
    message: MessageDto,
    targetUserIds: Iterable<string>,
  ): Promise<void> {
    let lastDto: NotificationDto | undefined;

    for (const userId of targetUserIds) {
      lastDto = await this.createForUser(
        userId,
        'NEW_MESSAGE',
        'Nuevo mensaje sobre un caso',
        message.body.length > 140 ? `${message.body.slice(0, 137)}...` : message.body,
        petId,
        { messageId: message.id, petId, sightingId: message.sightingId },
      );
    }

    if (lastDto) this.realtime.notifyCase(petId, lastDto);
  }

  async notifyCaseStatusChanged(
    petId: string,
    ownerId: string,
    status: PetStatus,
  ): Promise<void> {
    const [sightings, messages] = await Promise.all([
      this.prisma.sighting.findMany({
        where: { petId, reporterId: { not: null } },
        select: { reporterId: true },
      }),
      this.prisma.message.findMany({
        where: { petId, senderId: { not: null } },
        select: { senderId: true },
      }),
    ]);

    const recipients = new Set<string>([ownerId]);
    for (const sighting of sightings) {
      if (sighting.reporterId) recipients.add(sighting.reporterId);
    }
    for (const message of messages) {
      if (message.senderId) recipients.add(message.senderId);
    }

    const type: NotificationType = status === 'CERRADA' ? 'CASE_CLOSED' : 'STATUS_CHANGED';
    const title = status === 'ENCONTRADA' ? '¡Tu mascota fue encontrada!' : 'Cambió el estado del caso';
    let lastDto: NotificationDto | undefined;

    for (const userId of recipients) {
      lastDto = await this.createForUser(
        userId,
        type,
        title,
        `El caso pasó a estado ${status}.`,
        petId,
        { petId, status },
      );
    }

    if (lastDto) this.realtime.notifyCase(petId, lastDto);
  }
}
