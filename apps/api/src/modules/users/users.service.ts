import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type {
  Paginated,
  PetDto,
  SightingDto,
  UpdateProfileInput,
  UserDto,
} from '@petfinder/shared';
import { toPetDto, toSightingDto, toUserDto } from '../../common/mappers';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async me(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return toUserDto(user);
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<UserDto> {
    const data: Prisma.UserUpdateInput = {};

    if (input.name !== undefined) data.name = input.name;
    if (input.phone !== undefined) data.phone = input.phone === '' ? null : input.phone;
    if (input.avatarUrl !== undefined) data.avatarUrl = input.avatarUrl === '' ? null : input.avatarUrl;

    const user = await this.prisma.user.update({ where: { id: userId }, data });
    return toUserDto(user);
  }

  async myPets(userId: string, page: number, limit: number): Promise<Paginated<PetDto>> {
    const [items, total] = await Promise.all([
      this.prisma.pet.findMany({
        where: { ownerId: userId },
        include: { owner: true, _count: { select: { sightings: true } } },
        orderBy: { lostAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.pet.count({ where: { ownerId: userId } }),
    ]);

    return {
      items: items.map((pet) => toPetDto(pet, pet._count.sightings)),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async mySightings(userId: string, page: number, limit: number): Promise<Paginated<SightingDto>> {
    const [items, total] = await Promise.all([
      this.prisma.sighting.findMany({
        where: { reporterId: userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.sighting.count({ where: { reporterId: userId } }),
    ]);

    return {
      items: items.map(toSightingDto),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }

  async listUsers(
    requesterRole: string,
    page: number,
    limit: number,
  ): Promise<Paginated<UserDto>> {
    if (requesterRole !== 'ADMIN') throw new ForbiddenException('Solo administradores');

    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count(),
    ]);

    return {
      items: items.map(toUserDto),
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  }
}
