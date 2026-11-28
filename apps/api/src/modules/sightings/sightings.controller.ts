import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createSightingSchema,
  listSightingsQuerySchema,
  updateSightingStatusSchema,
  type CreateSightingInput,
  type Paginated,
  type SightingDto,
  type SightingStatus,
} from '@petfinder/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { SightingsService } from './sightings.service';

type ListSightingsQuery = {
  petId?: string;
  status?: SightingStatus;
  page: number;
  limit: number;
};

@ApiTags('sightings')
@Controller('sightings')
export class SightingsController {
  constructor(private readonly sightings: SightingsService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Reportar un avistamiento (público)' })
  create(
    @Body(new ZodValidationPipe(createSightingSchema)) body: CreateSightingInput,
    @CurrentUser(true) user?: AuthenticatedUser,
  ): Promise<SightingDto> {
    return this.sightings.create(body, user);
  }

  @Public()
  @Get()
  @ApiOperation({ summary: 'Listar avistamientos con filtros' })
  list(
    @Query(new ZodValidationPipe(listSightingsQuerySchema)) query: ListSightingsQuery,
  ): Promise<Paginated<SightingDto>> {
    return this.sightings.list(query);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar el estado de un avistamiento (dueño del pet o ADMIN)' })
  updateStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updateSightingStatusSchema)) body: { status: SightingStatus },
  ): Promise<SightingDto> {
    return this.sightings.updateStatus(id, body.status, user);
  }
}
