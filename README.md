# PetFinder

Plataforma web comunitaria para reportar, buscar y encontrar mascotas desaparecidas (perros, gatos y otros). Incluye publicación de casos, reportes de avistamiento, mensajería con el propietario, notificaciones en tiempo real y seguimiento del estado de cada caso.

## Arquitectura

Monorepo npm con tres paquetes:

| Paquete | Descripción | Tecnología |
| --- | --- | --- |
| `apps/api` | API REST, WebSocket, Prisma y reglas de negocio | NestJS 11, TypeScript, Socket.IO, Swagger |
| `apps/web` | Interfaz pública y área privada | Next.js (App Router), React 19, Tailwind CSS, shadcn/ui, TanStack Query, React Leaflet |
| `packages/shared` | Contratos compartidos (Zod, tipos, enum labels) | TypeScript + Zod |

```
apps/api  ──▶ @petfinder/shared ◀── apps/web
     │                                  │
     └── Prisma ──▶ MySQL 8            └── Next.js SSR/CSR
     └── Socket.IO ◀──────────────────────┘
```

### Módulos del backend

`auth`, `users`, `pets`, `sightings`, `messages`, `notifications`, `uploads`, `mail`, `prisma` y `realtime`. Guardas JWT/Roles, validación con Zod, JWT de acceso + refresh rotativo, Swagger y CORS configurables.

### Modelo de datos

`User`, `RefreshToken`, `Pet`, `Sighting`, `Message` y `Notification` con relaciones 1:N / N:M, enums alineados con `packages/shared` e índices para búsqueda por estado/fecha/ciudad/ubicación. Ver `apps/api/prisma/schema.prisma`.

## Puesta en marcha

### 1. Requisitos

- Node.js >= 20
- Docker + Docker Compose (o MySQL 8 local)

### 2. Configuración

```bash
cp .env.example .env
# Edita al menos JWT_ACCESS_SECRET, JWT_REFRESH_SECRET y DATABASE_URL
```

### 3. Con Docker Compose

```bash
docker compose up --build
```

Servicios:

- Web: http://localhost:3000
- API: http://localhost:3001/api/v1
- Swagger: http://localhost:3001/docs
- MySQL: localhost:3306 (`petfinder` / `petfinder_pass`)

El contenedor de la API aplica las migraciones antes de arrancar. Para cargar datos de ejemplo:

```bash
docker compose exec api npm run prisma:seed --workspace @petfinder/api
```

### 4. Sin Docker

```bash
npm install
# Crea MySQL 8 y ajusta DATABASE_URL en .env; la API lee .env desde la raíz
npm run db:migrate
npm run db:seed
npm run dev
```

> Si usas MySQL local, puedes levantar solo la base con `docker compose up -d mysql`. En el entorno de desarrollo actual se usa una instancia MySQL 8 aislada en `127.0.0.1:3307` (ver `DATABASE_URL` de `.env`); Docker Compose sobrescribe esa variable con el host `mysql:3306`.

## Variables de entorno

Consulta `.env.example`. Los grupos principales son:

- **DB:** `DATABASE_URL`, credenciales MySQL.
- **API:** `API_PORT`, `API_PREFIX`, `JWT_*`, `BCRYPT_ROUNDS`, `CORS_ORIGIN`.
- **Storage:** `STORAGE_DRIVER=local|s3`, `LOCAL_STORAGE_DIR`, credenciales S3.
- **Mail:** `MAIL_DRIVER=console|smtp`, configuración SMTP.
- **Web:** `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_MAP_TILE_URL`.

En producción, usa secretos fuertes distintos para access y refresh, HTTPS y un bucket S3 (o compatible) para imágenes.

## Flujos principales

1. **Registro / login** → verificación de correo → perfil.
2. **Reportar mascota** (`/reportar`): formulario con mapa y fotos → caso público con URL `/mascotas/<slug>`, estado `DESAPARECIDA`.
3. **Buscar** (`/mascotas`): filtros, listado y mapa con marcadores.
4. **Reportar avistamiento**: formulario público que notifica al dueño (DB + Socket.IO).
5. **Contactar al dueño**: mensajería asociada al caso.
6. **Seguimiento**: el dueño actualiza el estado a `ENCONTRADA` o `CERRADA` desde `/mis-casos`.

### Acceso desde otros dispositivos (misma Wi-Fi)

La web escucha en `0.0.0.0:3000` y el API en `0.0.0.0:3001`. Con la IP LAN de la máquina (`192.168.88.126` en este entorno) los demás dispositivos entran a:

- Web: `http://192.168.88.126:3000`
- API/Swagger: `http://192.168.88.126:3001/docs`

Hay un QR listo para escanear en `petfinder-acceso-wifi.png`. `apps/web/.env.local` y `.env` apuntan a esa IP para que las peticiones y las fotos funcionen fuera del equipo. Si el firewall de Windows bloquea el acceso, permite TCP 3000 y 3001 en la red privada (requiere administrador):

```powershell
New-NetFirewallRule -DisplayName "PetFinder 3000" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private
New-NetFirewallRule -DisplayName "PetFinder 3001" -Direction Inbound -Protocol TCP -LocalPort 3001 -Action Allow -Profile Private
```

### Usuarios de prueba (multi usuario)

Cualquier visitante (sin sesión) ve las publicaciones en `/mascotas` y `/mascotas/<slug>`. Cada usuario solo puede editar **sus propios** casos; los avistamientos y mensajes de otros usuarios le llegan como notificaciones.

| Correo | Contraseña | Rol | Publicaciones seed |
| --- | --- | --- | --- |
| `admin@petfinder.local` | `Admin123!` | ADMIN | Ninguna (puede moderar) |
| `demo@petfinder.local` | `Demo1234!` | USER | Luna, Max, Michi |
| `ana@petfinder.local` | `Ana1234!` | USER | Sasha, Rocky |
| `carlos@petfinder.local` | `Carlos123!` | USER | Nina |
| `laura@petfinder.local` | `Laura123!` | USER | Ninguna; reporta avistamientos de casos ajenos |

Para probar la colaboración: entra con Laura, reporta un avistamiento de Nina o Sasha y comprueba cómo cambian las notificaciones al entrar con Carlos o Ana.

## Comandos útiles

```bash
npm run dev         # API + Web en modo desarrollo
npm run build       # Compila shared, API y Web
npm run typecheck   # Verificación TypeScript de los tres paquetes
npm run db:generate # Prisma generate
npm run db:migrate  # Migración de desarrollo
npm run db:studio   # Prisma Studio
npm run smoke       # Smoke test del API sin base de datos
```

El seed crea además tres imágenes de ejemplo en `uploads/seed-*.svg` para que el listado y el detalle se vean completos desde el primer arranque.

## Decisiones y próximos pasos

- Los formularios comparten esquemas Zod con la API para evitar divergencias de validación.
- Las fotos se suben antes de guardar el caso (`POST /uploads`) y se envían como URLs; en local se sirven desde `/uploads`.
- Las notificaciones se persisten y además se emiten por Socket.IO a las salas `user:<id>` y `case:<petId>`.
- `DELETE /pets/:id` elimina el caso físicamente (así lo permite el modelo de datos). Para conservar el historial de avistamientos y mensajes, usa `PATCH /pets/:id/status` con `CERRADA`.
- Mejoras futuras: matching automático por similitud de foto/ubicación, moderación de contenido, analítica y-rate limiting por IP.
