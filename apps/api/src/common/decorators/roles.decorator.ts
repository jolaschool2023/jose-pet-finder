import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@petfinder/shared';

export const ROLES_KEY = 'roles';

/** Restringe una ruta a los roles indicados (se evalúa en RolesGuard). */
export const Roles = (...roles: UserRole[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);
