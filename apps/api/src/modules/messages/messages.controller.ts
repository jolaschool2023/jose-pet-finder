import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createMessageSchema,
  listMessagesQuerySchema,
  type CreateMessageInput,
  type MessageDto,
  type Paginated,
} from '@petfinder/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-user';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { MessagesService } from './messages.service';

type ListMessagesQuery = { petId?: string; page: number; limit: number };

@ApiTags('messages')
@Controller('messages')
export class MessagesController {
  constructor(private readonly messages: MessagesService) {}

  @Public()
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Enviar un mensaje sobre una mascota (público o autenticado)' })
  create(
    @Body(new ZodValidationPipe(createMessageSchema)) body: CreateMessageInput,
    @CurrentUser(true) user?: AuthenticatedUser,
  ): Promise<MessageDto> {
    return this.messages.create(body, user);
  }

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Listar mensajes (dueño/ADMIN ve el caso; usuario, los suyos)' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodValidationPipe(listMessagesQuerySchema)) query: ListMessagesQuery,
  ): Promise<Paginated<MessageDto>> {
    return this.messages.list(query, user);
  }
}
