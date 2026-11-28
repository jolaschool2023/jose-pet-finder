/**
 * Smoke test sin base de datos: valida que el grafo de dependencias de Nest
 * arranca, que las rutas públicas responden y que las privadas exigen JWT.
 * Ejecutar: npm run smoke --workspace @petfinder/api
 */
import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import request from 'supertest';
import type { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

const prismaStub = {
  onModuleInit: async () => undefined,
  onModuleDestroy: async () => undefined,
  $connect: async () => undefined,
  $disconnect: async () => undefined,
  pet: {
    findMany: async () => [],
    count: async () => 0,
    findUnique: async () => null,
    update: async () => null,
  },
};

async function main(): Promise<void> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prismaStub)
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  const config = app.get(ConfigService);
  const prefix = (config.get<string>('apiPrefix') ?? 'api/v1').replace(/^\/+|\/+$/g, '');
  app.setGlobalPrefix(prefix, { exclude: ['health'] });
  await app.init();

  const server = app.getHttpServer();
  const checks: Array<[string, number, string]> = [
    ['GET', 200, '/health'],
    ['GET', 200, '/api/v1/pets'],
    ['GET', 401, '/api/v1/auth/me'],
    ['GET', 401, '/api/v1/notifications'],
  ];

  let failed = false;
  for (const [method, expected, path] of checks) {
    const response = await request(server)[method.toLowerCase() as 'get'](path);
    const ok = response.status === expected;
    if (!ok) failed = true;
    console.log(`${ok ? 'OK  ' : 'FAIL'} ${method} ${path} -> ${response.status} (esperado ${expected})`);
  }

  await app.close();
  if (failed) process.exitCode = 1;
}

void main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
