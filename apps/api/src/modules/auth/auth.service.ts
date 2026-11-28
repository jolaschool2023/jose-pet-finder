import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { compare, hash } from 'bcryptjs';
import type { User } from '@prisma/client';
import type { SignOptions } from 'jsonwebtoken';
import type {
  AuthResponse,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UserDto,
} from '@petfinder/shared';
import { toUserDto } from '../../common/mappers';
import type {
  AuthenticatedUser,
  JwtPayload,
  RefreshPayload,
} from '../../common/interfaces/authenticated-user';
import { PrismaService } from '../../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

function parseTtlToMs(ttl: string, fallbackMs: number): number {
  const match = /^(\d+)\s*(s|m|h|d)$/i.exec(ttl.trim());
  if (!match) return fallbackMs;

  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const factor = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return amount * factor;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictException('Ya existe una cuenta con ese correo electrónico');

    const rounds = this.config.get<number>('bcryptRounds') ?? 12;
    const passwordHash = await hash(input.password, rounds);
    const verificationToken = randomBytes(32).toString('hex');

    const user = await this.prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        phone: input.phone && input.phone.trim() !== '' ? input.phone.trim() : null,
        passwordHash,
        verificationToken: this.hashToken(verificationToken),
      },
    });

    await this.sendSafely(() => this.mail.sendVerification(user.email, user.name, verificationToken));
    const tokens = await this.issueTokens(user);
    return { user: toUserDto(user), ...tokens };
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.isActive || !(await compare(input.password, user.passwordHash))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const tokens = await this.issueTokens(user);
    return { user: toUserDto(user), ...tokens };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    const secret = this.config.get<string>('jwt.refreshSecret') ?? 'cambia-este-otro-secreto-en-produccion';

    let payload: RefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<RefreshPayload>(refreshToken, { secret });
    } catch {
      throw new UnauthorizedException('Refresh token inválido o expirado');
    }

    if (payload.type !== 'refresh' || !payload.jti) {
      throw new UnauthorizedException('Refresh token inválido');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshToken) },
    });

    if (
      !stored ||
      stored.revokedAt !== null ||
      stored.expiresAt.getTime() <= Date.now() ||
      stored.userId !== payload.sub
    ) {
      throw new UnauthorizedException('Refresh token revocado o expirado');
    }

    const user = await this.prisma.user.findUnique({ where: { id: stored.userId } });
    if (!user || !user.isActive) throw new UnauthorizedException('Usuario inactivo o inexistente');

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokens(user);
  }

  async logout(user: AuthenticatedUser, refreshToken: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: this.hashToken(refreshToken),
        userId: user.id,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async verifyEmail(token: string): Promise<{ message: string }> {
    const tokenHash = this.hashToken(token);
    const user = await this.prisma.user.findFirst({ where: { verificationToken: tokenHash } });
    if (!user) throw new BadRequestException('Token de verificación inválido o ya utilizado');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date(), verificationToken: null },
    });

    return { message: 'Correo verificado correctamente' };
  }

  async forgotPassword(input: ForgotPasswordInput): Promise<{ message: string }> {
    const email = input.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });
    const genericMessage = 'Si la cuenta existe, enviaremos un enlace para restablecer la contraseña';

    if (!user || !user.isActive) return { message: genericMessage };

    const token = randomBytes(32).toString('hex');
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken: this.hashToken(token),
        resetTokenExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
      },
    });

    await this.sendSafely(() => this.mail.sendPasswordReset(user.email, user.name, token));
    return { message: genericMessage };
  }

  async resetPassword(input: ResetPasswordInput): Promise<{ message: string }> {
    const tokenHash = this.hashToken(input.token);
    const user = await this.prisma.user.findFirst({
      where: {
        resetToken: tokenHash,
        resetTokenExpiresAt: { gt: new Date() },
      },
    });

    if (!user) throw new BadRequestException('Token de restablecimiento inválido o expirado');

    const rounds = this.config.get<number>('bcryptRounds') ?? 12;
    const passwordHash = await hash(input.password, rounds);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, resetToken: null, resetTokenExpiresAt: null },
    });

    return { message: 'Contraseña actualizada correctamente' };
  }

  async me(userId: string): Promise<UserDto> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('Usuario no encontrado');
    return toUserDto(user);
  }

  private async issueTokens(user: User): Promise<{ accessToken: string; refreshToken: string }> {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    const accessSecret = this.config.get<string>('jwt.accessSecret') ?? 'cambia-este-secreto-en-produccion';
    const accessTtl = this.config.get<string>('jwt.accessTtl') ?? '15m';
    const refreshSecret = this.config.get<string>('jwt.refreshSecret') ?? 'cambia-este-otro-secreto-en-produccion';
    const refreshTtl = this.config.get<string>('jwt.refreshTtl') ?? '7d';

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret: accessSecret,
        expiresIn: accessTtl as SignOptions['expiresIn'],
      }),
      this.jwt.signAsync(
        { ...payload, type: 'refresh', jti: randomUUID() },
        { secret: refreshSecret, expiresIn: refreshTtl as SignOptions['expiresIn'] },
      ),
    ]);

    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(refreshToken),
        userId: user.id,
        expiresAt: new Date(Date.now() + parseTtlToMs(refreshTtl, 7 * 86_400_000)),
      },
    });

    return { accessToken, refreshToken };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private async sendSafely(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`No se pudo enviar el correo: ${message}`);
    }
  }
}
