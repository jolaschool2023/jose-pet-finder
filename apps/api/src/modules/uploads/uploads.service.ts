import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PutObjectCommand, S3Client, type S3ClientConfig } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import { mkdir, writeFile } from 'fs/promises';
import { join } from 'path';
import { UPLOAD_LIMITS } from '@petfinder/shared';
import { resolveStorageDir } from '../../common/storage-path';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

@Injectable()
export class UploadsService {
  private readonly driver: string;
  private readonly localDir: string;

  constructor(private readonly config: ConfigService) {
    this.driver = this.config.get<string>('storage.driver') ?? 'local';
    this.localDir = resolveStorageDir(this.config.get<string>('storage.localDir') ?? './uploads');
  }

  async upload(file: Express.Multer.File | undefined): Promise<{ url: string }> {
    if (!file) throw new BadRequestException('Debes enviar un archivo en el campo `file`');
    if (!(UPLOAD_LIMITS.allowedMimeTypes as readonly string[]).includes(file.mimetype)) {
      throw new BadRequestException('Formato no permitido. Usa JPG, PNG o WEBP');
    }
    if (file.size > UPLOAD_LIMITS.maxFileSizeBytes) {
      throw new BadRequestException('La imagen no puede superar los 5 MB');
    }

    const extension = EXTENSIONS[file.mimetype];
    if (!extension) throw new BadRequestException('Formato no permitido');

    if (this.driver === 's3') return this.uploadToS3(file.buffer, extension);
    return this.uploadToLocal(file.buffer, extension);
  }

  private async uploadToLocal(buffer: Buffer, extension: string): Promise<{ url: string }> {
    await mkdir(this.localDir, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(join(this.localDir, filename), buffer);
    return { url: `/uploads/${filename}` };
  }

  private async uploadToS3(buffer: Buffer, extension: string): Promise<{ url: string }> {
    const endpoint = this.config.get<string>('s3.endpoint') ?? '';
    const accessKey = this.config.get<string>('s3.accessKey') ?? '';
    const secretKey = this.config.get<string>('s3.secretKey') ?? '';

    const options: S3ClientConfig = {
      region: this.config.get<string>('s3.region') ?? 'us-east-1',
    };
    if (endpoint) options.endpoint = endpoint;
    if (accessKey && secretKey) {
      options.credentials = { accessKeyId: accessKey, secretAccessKey: secretKey };
    }

    const client = new S3Client(options);
    const key = `uploads/${randomUUID()}.${extension}`;
    const bucket = this.config.get<string>('s3.bucket') ?? 'petfinder';

    try {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: buffer,
          ContentType: `image/${extension === 'jpg' ? 'jpeg' : extension}`,
        }),
      );
    } finally {
      client.destroy();
    }

    const publicUrl = (this.config.get<string>('s3.publicUrl') ?? '').replace(/\/$/, '');
    if (!publicUrl) {
      throw new BadRequestException('S3_PUBLIC_URL no está configurada');
    }
    return { url: `${publicUrl}/${key}` };
  }
}
