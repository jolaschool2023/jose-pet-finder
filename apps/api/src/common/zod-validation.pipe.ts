import {
  ArgumentMetadata,
  BadRequestException,
  Injectable,
  type PipeTransform,
} from '@nestjs/common';
import { ZodError, type ZodTypeAny } from 'zod';

export type ZodPipeTarget = 'body' | 'query' | 'param' | 'custom';

/**
 * Valida y transforma el valor recibido con un esquema Zod del paquete compartido.
 * Se aplica por ruta: `@Body(new ZodValidationPipe(schema))`, `@Query(...)`, `@Param(...)`.
 */
@Injectable()
export class ZodValidationPipe implements PipeTransform<unknown, unknown> {
  constructor(
    private readonly schema: ZodTypeAny,
    private readonly target?: ZodPipeTarget,
  ) {}

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    if (this.target && this.target !== 'custom' && metadata.type !== this.target) {
      return value;
    }

    try {
      return this.schema.parse(value);
    } catch (error: unknown) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          statusCode: 400,
          error: 'Bad Request',
          message: error.issues.map((issue) => this.formatIssue(issue)),
        });
      }
      throw error;
    }
  }

  private formatIssue(issue: ZodError['issues'][number]): string {
    const path = issue.path.map(String).join('.');
    return path ? `${path}: ${issue.message}` : issue.message;
  }
}
