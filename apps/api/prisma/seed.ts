import { Prisma, PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const BOGOTA = { latitude: 4.711, longitude: -74.0721 };

interface UserSeed {
  id: string;
  email: string;
  name: string;
  phone: string;
  password: string;
  role?: 'ADMIN' | 'USER';
}

type PetSeed = Omit<Prisma.PetUncheckedCreateInput, 'ownerId' | 'createdAt' | 'updatedAt'>;

async function upsertUser(seed: UserSeed) {
  const passwordHash = await hash(seed.password, 12);
  const data = {
    id: seed.id,
    email: seed.email,
    name: seed.name,
    phone: seed.phone,
    passwordHash,
    role: seed.role ?? ('USER' as const),
    emailVerifiedAt: new Date(),
    isActive: true,
  };

  return prisma.user.upsert({
    where: { email: seed.email },
    create: data,
    update: {
      name: data.name,
      phone: data.phone,
      passwordHash: data.passwordHash,
      role: data.role,
      emailVerifiedAt: data.emailVerifiedAt,
      isActive: true,
    },
  });
}

async function upsertPet(pet: PetSeed, ownerId: string) {
  return prisma.pet.upsert({
    where: { id: pet.id },
    create: { ...pet, ownerId },
    update: { ...pet, ownerId },
  });
}

async function main(): Promise<void> {
  const admin = await upsertUser({
    id: 'seed-user-admin',
    email: 'admin@petfinder.local',
    name: 'Administrador PetFinder',
    phone: '+573004445566',
    password: 'Admin123!',
    role: 'ADMIN',
  });

  const demo = await upsertUser({
    id: 'seed-user-demo',
    email: 'demo@petfinder.local',
    name: 'Usuario Demo',
    phone: '+573001112233',
    password: 'Demo1234!',
  });

  const ana = await upsertUser({
    id: 'seed-user-ana',
    email: 'ana@petfinder.local',
    name: 'Ana Torres',
    phone: '+573002223344',
    password: 'Ana1234!',
  });

  const carlos = await upsertUser({
    id: 'seed-user-carlos',
    email: 'carlos@petfinder.local',
    name: 'Carlos Ruiz',
    phone: '+573003334455',
    password: 'Carlos123!',
  });

  const laura = await upsertUser({
    id: 'seed-user-laura',
    email: 'laura@petfinder.local',
    name: 'Laura Gómez',
    phone: '+573004445566',
    password: 'Laura123!',
  });

  // Publicaciones de Demo (3), Ana (2) y Carlos (1). Todas son visibles
  // públicamente; solo sus dueños pueden editarlas.
  const pets: Array<{ pet: PetSeed; ownerId: string }> = [
    {
      ownerId: demo.id,
      pet: {
        id: 'seed-pet-luna',
        slug: 'luna-bogota-001',
        name: 'Luna',
        type: 'PERRO',
        breed: 'Labradora',
        size: 'MEDIANO',
        color: 'Dorado',
        characteristics: 'Mancha blanca en el pecho',
        sex: 'HEMBRA',
        age: '3 años',
        mainPhotoUrl: '/uploads/seed-luna.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-20T09:00:00.000Z'),
        approximateTime: '09:00',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'Chapinero',
        latitude: 4.6486,
        longitude: -74.0528,
        description: 'Salió del parque cerca de la calle 85 y no ha regresado.',
        contactName: demo.name,
        contactPhone: demo.phone,
        contactEmail: demo.email,
        rewardAmount: 100000,
        rewardCurrency: 'COP',
        status: 'DESAPARECIDA',
        views: 12,
      },
    },
    {
      ownerId: demo.id,
      pet: {
        id: 'seed-pet-max',
        slug: 'max-bogota-002',
        name: 'Max',
        type: 'PERRO',
        breed: 'Criollo',
        size: 'GRANDE',
        color: 'Negro con blanco',
        characteristics: 'Collar rojo',
        sex: 'MACHO',
        age: '5 años',
        mainPhotoUrl: '/uploads/seed-max.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-18T17:30:00.000Z'),
        approximateTime: '17:30',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'Usaquén',
        latitude: 4.7466,
        longitude: -74.0317,
        description: 'Se escapó mientras paseaba en el parque de Usaquén.',
        contactName: demo.name,
        contactPhone: demo.phone,
        contactEmail: demo.email,
        rewardAmount: null,
        rewardCurrency: 'COP',
        status: 'DESAPARECIDA',
        views: 7,
      },
    },
    {
      ownerId: demo.id,
      pet: {
        id: 'seed-pet-michi',
        slug: 'michi-bogota-003',
        name: 'Michi',
        type: 'GATO',
        breed: null,
        size: 'PEQUENO',
        color: 'Gris',
        characteristics: 'Ojo izquierdo de color ámbar',
        sex: 'MACHO',
        age: '2 años',
        mainPhotoUrl: '/uploads/seed-michi.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-21T08:15:00.000Z'),
        approximateTime: '08:15',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'La Candelaria',
        latitude: BOGOTA.latitude,
        longitude: BOGOTA.longitude,
        description: 'Se perdió cerca de la Plaza de Bolívar, es muy tímido.',
        contactName: demo.name,
        contactPhone: demo.phone,
        contactEmail: demo.email,
        rewardAmount: 50000,
        rewardCurrency: 'COP',
        status: 'ENCONTRADA',
        views: 21,
      },
    },
    {
      ownerId: ana.id,
      pet: {
        id: 'seed-pet-sasha',
        slug: 'sasha-chapinero-004',
        name: 'Sasha',
        type: 'GATO',
        breed: 'Siamesa',
        size: 'PEQUENO',
        color: 'Blanco con orejas grises',
        characteristics: 'Collar azul con campana',
        sex: 'HEMBRA',
        age: '1 año',
        mainPhotoUrl: '/uploads/seed-sasha.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-23T19:10:00.000Z'),
        approximateTime: '19:10',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'Chapinero Alto',
        latitude: 4.6612,
        longitude: -74.0582,
        description: 'Se escurrió por la ventana del apartamento y no ha vuelto.',
        contactName: ana.name,
        contactPhone: ana.phone,
        contactEmail: ana.email,
        rewardAmount: 80000,
        rewardCurrency: 'COP',
        status: 'DESAPARECIDA',
        views: 9,
      },
    },
    {
      ownerId: ana.id,
      pet: {
        id: 'seed-pet-rocky',
        slug: 'rocky-usaquen-005',
        name: 'Rocky',
        type: 'PERRO',
        breed: 'Beagle',
        size: 'MEDIANO',
        color: 'Marrón y blanco',
        characteristics: 'Muy amigable, responde al nombre',
        sex: 'MACHO',
        age: '4 años',
        mainPhotoUrl: '/uploads/seed-rocky.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-14T12:00:00.000Z'),
        approximateTime: '12:00',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'Usaquén',
        latitude: 4.7551,
        longitude: -74.0497,
        description: 'Se perdió durante una caminata y fue devuelto por un vecino.',
        contactName: ana.name,
        contactPhone: ana.phone,
        contactEmail: ana.email,
        rewardAmount: null,
        rewardCurrency: 'COP',
        status: 'ENCONTRADA',
        views: 34,
      },
    },
    {
      ownerId: carlos.id,
      pet: {
        id: 'seed-pet-nina',
        slug: 'nina-teusaquillo-006',
        name: 'Nina',
        type: 'PERRO',
        breed: 'Pug',
        size: 'PEQUENO',
        color: 'Beige',
        characteristics: 'Ojo derecho con mancha oscura',
        sex: 'HEMBRA',
        age: '6 años',
        mainPhotoUrl: '/uploads/seed-nina.svg',
        additionalPhotoUrls: [],
        lostAt: new Date('2026-11-24T07:45:00.000Z'),
        approximateTime: '07:45',
        country: 'Colombia',
        department: 'Bogotá',
        city: 'Bogotá',
        zone: 'Teusaquillo',
        latitude: 4.6598,
        longitude: -74.0763,
        description: 'Se asustó con una moto y salió corriendo hacia el parque.',
        contactName: carlos.name,
        contactPhone: carlos.phone,
        contactEmail: carlos.email,
        rewardAmount: 150000,
        rewardCurrency: 'COP',
        status: 'DESAPARECIDA',
        views: 5,
      },
    },
  ];

  for (const { pet, ownerId } of pets) {
    await upsertPet(pet, ownerId);
  }

  // Laura (sin mascotas propias) reporta avistamientos de casos ajenos.
  const sightings: Prisma.SightingUncheckedCreateInput[] = [
    {
      id: 'seed-sighting-001',
      petId: 'seed-pet-luna',
      reporterId: admin.id,
      reporterName: admin.name,
      reporterPhone: admin.phone,
      reporterEmail: admin.email,
      species: 'PERRO',
      color: 'Dorado',
      description: 'Vi una labradora dorada cerca de la calle 85 con carrera 7.',
      latitude: 4.6495,
      longitude: -74.0519,
      city: 'Bogotá',
      zone: 'Chapinero',
      seenAt: new Date('2026-11-22T16:00:00.000Z'),
      status: 'PENDIENTE',
    },
    {
      id: 'seed-sighting-002',
      petId: 'seed-pet-sasha',
      reporterId: laura.id,
      reporterName: laura.name,
      reporterPhone: laura.phone,
      reporterEmail: laura.email,
      species: 'GATO',
      color: 'Blanco con orejas grises',
      description: 'Vi un gato siamés con collar azul en el parque de Chapinero Alto.',
      latitude: 4.6608,
      longitude: -74.0571,
      city: 'Bogotá',
      zone: 'Chapinero Alto',
      seenAt: new Date('2026-11-24T18:20:00.000Z'),
      status: 'PENDIENTE',
    },
    {
      id: 'seed-sighting-003',
      petId: 'seed-pet-nina',
      reporterId: laura.id,
      reporterName: laura.name,
      reporterPhone: laura.phone,
      reporterEmail: laura.email,
      species: 'PERRO',
      color: 'Beige',
      description: 'Un pug beige está cerca de la carrera 13 con calle 65.',
      latitude: 4.6579,
      longitude: -74.0752,
      city: 'Bogotá',
      zone: 'Teusaquillo',
      seenAt: new Date('2026-11-25T08:10:00.000Z'),
      status: 'PENDIENTE',
    },
  ];

  for (const sighting of sightings) {
    await prisma.sighting.upsert({
      where: { id: sighting.id },
      create: sighting,
      update: {
        petId: sighting.petId,
        reporterId: sighting.reporterId,
        status: sighting.status,
      },
    });
  }

  const messages: Prisma.MessageUncheckedCreateInput[] = [
    {
      id: 'seed-message-001',
      petId: 'seed-pet-luna',
      sightingId: 'seed-sighting-001',
      senderId: ana.id,
      senderName: ana.name,
      senderEmail: ana.email,
      senderPhone: ana.phone,
      body: 'Hola, vi tu publicación y creo que el perro que avisté es Luna.',
      isFromOwner: false,
    },
    {
      id: 'seed-message-002',
      petId: 'seed-pet-luna',
      sightingId: 'seed-sighting-001',
      senderId: demo.id,
      senderName: demo.name,
      senderEmail: demo.email,
      senderPhone: demo.phone,
      body: '¡Gracias! ¿Podrías enviarme una foto del avistamiento?',
      isFromOwner: true,
    },
    {
      id: 'seed-message-003',
      petId: 'seed-pet-sasha',
      sightingId: 'seed-sighting-002',
      senderId: laura.id,
      senderName: laura.name,
      senderEmail: laura.email,
      senderPhone: laura.phone,
      body: 'Tengo una foto de Sasha tomada esta tarde cerca del parque.',
      isFromOwner: false,
    },
  ];

  for (const message of messages) {
    await prisma.message.upsert({
      where: { id: message.id },
      create: message,
      update: { body: message.body, isFromOwner: message.isFromOwner },
    });
  }

  const notifications: Prisma.NotificationUncheckedCreateInput[] = [
    {
      id: 'seed-notification-001',
      userId: demo.id,
      petId: 'seed-pet-luna',
      type: 'NEW_SIGHTING',
      title: 'Posible avistamiento de Luna',
      body: `${ana.name} reportó un avistamiento cerca de Chapinero.`,
      data: { petSlug: 'luna-bogota-001' },
    },
    {
      id: 'seed-notification-002',
      userId: demo.id,
      petId: 'seed-pet-luna',
      type: 'NEW_MESSAGE',
      title: 'Nuevo mensaje sobre Luna',
      body: `${ana.name} te envió un mensaje.`,
      data: { petSlug: 'luna-bogota-001' },
    },
    {
      id: 'seed-notification-003',
      userId: ana.id,
      petId: 'seed-pet-sasha',
      type: 'NEW_SIGHTING',
      title: 'Posible avistamiento de Sasha',
      body: `${laura.name} reportó un avistamiento en Chapinero Alto.`,
      data: { petSlug: 'sasha-chapinero-004' },
    },
    {
      id: 'seed-notification-004',
      userId: ana.id,
      petId: 'seed-pet-sasha',
      type: 'NEW_MESSAGE',
      title: 'Nuevo mensaje sobre Sasha',
      body: `${laura.name} te envió una foto del avistamiento.`,
      data: { petSlug: 'sasha-chapinero-004' },
    },
    {
      id: 'seed-notification-005',
      userId: carlos.id,
      petId: 'seed-pet-nina',
      type: 'NEW_SIGHTING',
      title: 'Posible avistamiento de Nina',
      body: `${laura.name} reportó un avistamiento en Teusaquillo.`,
      data: { petSlug: 'nina-teusaquillo-006' },
    },
  ];

  for (const notification of notifications) {
    await prisma.notification.upsert({
      where: { id: notification.id },
      create: notification,
      update: {
        title: notification.title,
        body: notification.body,
        data: notification.data,
      },
    });
  }

  console.info(
    'Seed listo. Usuarios: admin@petfinder.local / Admin123!, ' +
      'demo@petfinder.local / Demo1234!, ana@petfinder.local / Ana1234!, ' +
      'carlos@petfinder.local / Carlos123!, laura@petfinder.local / Laura123!. ' +
      `Centro del mapa: ${BOGOTA.latitude}, ${BOGOTA.longitude}`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
