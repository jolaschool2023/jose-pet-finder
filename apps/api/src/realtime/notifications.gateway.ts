import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { NotificationDto } from '@petfinder/shared';
import type { JwtPayload } from '../common/interfaces/authenticated-user';

@WebSocketGateway({
  path: '/notifications',
  // Se evalúa antes de que ConfigModule cargue .env, por eso se refleja el
  // origen de la petición (necesario para acceder desde otros dispositivos).
  cors: { origin: true, credentials: true },
})
export class NotificationsGateway implements OnGatewayConnection {
  @WebSocketServer()
  server?: Server;

  private readonly accessSecret: string;

  constructor(
    private readonly config: ConfigService,
    private readonly jwt: JwtService,
  ) {
    this.accessSecret = this.config.get<string>('jwt.accessSecret') ?? 'cambia-este-secreto-en-produccion';
  }

  async handleConnection(client: Socket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const payload = await this.jwt.verifyAsync<JwtPayload>(token, { secret: this.accessSecret });
      const userId = payload.sub;
      if (typeof userId !== 'string' || userId.length === 0) {
        client.disconnect(true);
        return;
      }

      client.data.userId = userId;
      await client.join(`user:${userId}`);
    } catch {
      client.disconnect(true);
    }
  }

  @SubscribeMessage('join-case')
  async joinCase(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { petId?: unknown },
  ): Promise<{ ok: boolean }> {
    const petId = payload?.petId;
    if (typeof petId !== 'string' || petId.length === 0) return { ok: false };
    await client.join(`case:${petId}`);
    return { ok: true };
  }

  notifyUser(userId: string, notification: NotificationDto): void {
    this.server?.to(`user:${userId}`).emit('notification', notification);
  }

  notifyCase(petId: string, notification: NotificationDto): void {
    this.server?.to(`case:${petId}`).emit('notification', notification);
  }

  private extractToken(client: Socket): string | undefined {
    const auth = client.handshake.auth as { token?: unknown } | undefined;
    if (typeof auth?.token === 'string' && auth.token.length > 0) return auth.token;

    const header = client.handshake.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice('Bearer '.length);
    }

    return undefined;
  }
}
