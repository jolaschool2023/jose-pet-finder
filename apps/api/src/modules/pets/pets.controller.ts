import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createPetSchema,
  listPetsQuerySchema,
  updatePetSchema,
  updatePetStatusSchema,
  type CreatePetInput,
  type ListPetsQuery,
  type Paginated,
  type PetDto,
  type SightingDto,
  type UpdatePetInput,
} from '@petfinder/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { PetsService } from './pets.service';

@ApiTags('pets')
@Controller('pets')
export class PetsController {
  constructor(private readonly pets: PetsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Buscar mascotas con filtros y paginación' })
  list(
    @Query(new ZodValidationPipe(listPetsQuerySchema)) query: ListPetsQuery,
  ): Promise<Paginated<PetDto>> {
    return this.pets.list(query);
  }

  @Public()
  @Get(':slug')
  @ApiOperation({ summary: 'Obtener una mascota por slug (incrementa vistas)' })
  findBySlug(@Param('slug') slug: string): Promise<PetDto> {
    return this.pets.findBySlug(slug);
  }

  @Post()
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Publicar una mascota desaparecida' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(createPetSchema)) body: CreatePetInput,
  ): Promise<PetDto> {
    return this.pets.create(body, user);
  }

  @Patch(':id/status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cambiar el estado del caso y notificar a los participantes' })
  changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePetStatusSchema)) body: { status: PetDto['status'] },
  ): Promise<PetDto> {
    return this.pets.changeStatus(id, body.status, user);
  }

  @Patch(':id')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar una mascota (dueño o administrador)' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(updatePetSchema)) body: UpdatePetInput,
  ): Promise<PetDto> {
    return this.pets.update(id, body, user);
  }

  @Delete(':id')
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Eliminar una mascota (dueño o administrador)' })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.pets.remove(id, user);
  }

  @Get(':id/sightings')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar avistamientos de una mascota (dueño o administrador)' })
  listSightings(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<Paginated<SightingDto>> {
    return this.pets.listSightingsForPet(id, user, { page, limit });
  }
}
