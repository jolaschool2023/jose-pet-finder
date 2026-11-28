import { createParamDecorator, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from '../interfaces/authenticated-user';
import type { OptionalRequestWithUser, RequestWithUser } from '../interfaces/request-with-user';

/**
 * Devuelve el usuario autenticado. Con `@CurrentUser(true)` en rutas públicas
 * devuelve `undefined` cuando no hay token.
 */
export const CurrentUser = createParamDecorator(
  (optional: boolean, context: ExecutionContext): AuthenticatedUser | undefined => {
    const request = context.switchToHttp().getRequest<OptionalRequestWithUser>();
    const user = request.user;

    if (!user) {
      if (optional) return undefined;
      throw new UnauthorizedException('Autenticación requerida');
    }

    return (request as RequestWithUser).user;
  },
);
