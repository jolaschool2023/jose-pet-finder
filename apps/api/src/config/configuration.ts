export default () => ({
  port: Number(process.env.API_PORT ?? 3001),
  apiPrefix: process.env.API_PREFIX ?? 'api/v1',
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:3000',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'cambia-este-secreto-en-produccion',
    accessTtl: process.env.JWT_ACCESS_TTL ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET ?? 'cambia-este-otro-secreto-en-produccion',
    refreshTtl: process.env.JWT_REFRESH_TTL ?? '7d',
  },
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS ?? 12),
  storage: {
    driver: process.env.STORAGE_DRIVER ?? 'local',
    localDir: process.env.LOCAL_STORAGE_DIR ?? './uploads',
    publicAppUrl: process.env.PUBLIC_APP_URL ?? 'http://localhost:3000',
  },
  s3: {
    endpoint: process.env.S3_ENDPOINT ?? '',
    region: process.env.S3_REGION ?? 'us-east-1',
    bucket: process.env.S3_BUCKET ?? 'petfinder',
    accessKey: process.env.S3_ACCESS_KEY ?? '',
    secretKey: process.env.S3_SECRET_KEY ?? '',
    publicUrl: process.env.S3_PUBLIC_URL ?? '',
  },
  mail: {
    driver: process.env.MAIL_DRIVER ?? 'console',
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.MAIL_FROM ?? 'PetFinder <no-reply@petfinder.local>',
  },
});
