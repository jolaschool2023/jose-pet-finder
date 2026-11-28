import 'reflect-metadata';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  const corsOrigins = (config.get<string>('corsOrigin') ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins,
    credentials: true,
  });

  const prefix = (config.get<string>('apiPrefix') ?? 'api/v1').replace(/^\/+|\/+$/g, '');
  app.setGlobalPrefix(prefix, { exclude: ['health'] });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('PetFinder API')
    .setDescription(
      'API REST para reportar mascotas desaparecidas, registrar avistamientos, ' +
        'enviar mensajes y recibir notificaciones en tiempo real.',
    )
    .setVersion('1.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }, 'access-token')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig, { ignoreGlobalPrefix: false });
  SwaggerModule.setup('docs', app, document);

  const port = config.get<number>('port') ?? 3001;
  await app.listen(port);
}

void bootstrap();
