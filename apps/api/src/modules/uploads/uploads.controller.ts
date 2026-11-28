import {
  BadRequestException,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UPLOAD_LIMITS } from '@petfinder/shared';
import multer from 'multer';
import { UploadsService } from './uploads.service';

@ApiTags('uploads')
@ApiBearerAuth()
@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: multer.memoryStorage(),
      limits: { fileSize: UPLOAD_LIMITS.maxFileSizeBytes, files: 1 },
      fileFilter: (_request, file, callback) => {
        if (!(UPLOAD_LIMITS.allowedMimeTypes as readonly string[]).includes(file.mimetype)) {
          callback(new BadRequestException('Formato no permitido. Usa JPG, PNG o WEBP'), false);
          return;
        }
        callback(null, true);
      },
    }),
  )
  @ApiOperation({ summary: 'Subir una imagen (campo multipart `file`, máx. 5 MB)' })
  upload(@UploadedFile() file: Express.Multer.File): Promise<{ url: string }> {
    return this.uploads.upload(file);
  }
}
