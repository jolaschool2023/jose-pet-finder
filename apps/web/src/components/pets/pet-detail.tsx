'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarDays,
  Coins,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  Ruler,
  Share2,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  PET_SEX_LABELS,
  PET_SIZE_LABELS,
  PET_TYPE_LABELS,
} from '@petfinder/shared';
import { MessageForm } from '@/components/pets/message-form';
import { PetImage } from '@/components/pets/pet-image';
import { SightingForm } from '@/components/pets/sighting-form';
import { PetStatusBadge, SightingStatusBadge } from '@/components/pets/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { messagesApi, normalizeMessages, petsApi, sightingsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { cn, formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';

const PetMap = dynamic(
  () => import('@/components/pets/pet-map').then((module) => module.PetMap),
  { ssr: false, loading: () => <Skeleton className="h-80 w-full rounded-xl" /> },
);

export function PetDetail() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params.slug === 'string' ? params.slug : '';
  const [activePhoto, setActivePhoto] = React.useState(0);

  const petQuery = useQuery({
    queryKey: queryKeys.pets.detail(slug),
    queryFn: () => petsApi.getBySlug(slug),
    enabled: Boolean(slug),
  });
  const pet = petQuery.data;

  const sightingsQuery = useQuery({
    queryKey: queryKeys.sightings.byPet(pet?.id ?? ''),
    queryFn: () => sightingsApi.list({ petId: pet?.id ?? '', limit: 20 }),
    enabled: Boolean(pet?.id),
  });
  const messagesQuery = useQuery({
    queryKey: queryKeys.messages.byPet(pet?.id ?? ''),
    queryFn: () => messagesApi.list(pet?.id ?? ''),
    enabled: Boolean(pet?.id),
  });

  React.useEffect(() => {
    setActivePhoto(0);
  }, [slug]);

  if (petQuery.isPending) {
    return (
      <div className="container space-y-6 py-8">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-96 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (petQuery.isError || !pet) {
    return (
      <div className="container flex min-h-[50vh] flex-col items-center justify-center gap-4 py-12 text-center">
        <PawPrint className="size-12 text-muted-foreground" />
        <h1 className="text-2xl font-bold">No encontramos esta mascota</h1>
        <p className="max-w-md text-muted-foreground">
          {getErrorMessage(petQuery.error)}. Es posible que el caso haya sido cerrado o que el enlace sea incorrecto.
        </p>
        <Button asChild><Link href="/mascotas">Volver al buscador</Link></Button>
      </div>
    );
  }

  const photos = [pet.mainPhotoUrl, ...pet.additionalPhotoUrls].filter(Boolean);
  const sightings = sightingsQuery.data?.items ?? [];
  const messages = normalizeMessages(messagesQuery.data);

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Enlace copiado al portapapeles.');
    } catch {
      toast.error('No se pudo copiar el enlace.');
    }
  };

  return (
    <div className="container space-y-8 py-8 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/mascotas"><ArrowLeft /> Volver al buscador</Link>
        </Button>
        <Button variant="outline" size="sm" onClick={() => void share()}>
          <Share2 /> Compartir caso
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          <section>
            <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted">
              {photos.length > 0 ? (
                <PetImage
                  src={photos[Math.min(activePhoto, photos.length - 1)]}
                  alt={`Foto de ${pet.name}`}
                  sizes="(max-width: 1024px) 100vw, 750px"
                  priority
                />
              ) : (
                <div className="flex h-full items-center justify-center text-muted-foreground">
                  <PawPrint className="size-16" />
                </div>
              )}
              <div className="absolute left-4 top-4"><PetStatusBadge status={pet.status} /></div>
            </div>
            {photos.length > 1 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {photos.map((photo, index) => (
                  <button
                    key={photo}
                    type="button"
                    onClick={() => setActivePhoto(index)}
                    aria-label={`Ver foto ${index + 1}`}
                    aria-pressed={index === activePhoto}
                    className={cn(
                      'relative size-20 overflow-hidden rounded-lg border-2 transition-colors',
                      index === activePhoto ? 'border-primary' : 'border-transparent hover:border-primary/50',
                    )}
                  >
                    <PetImage src={photo} alt={`Miniatura ${index + 1} de ${pet.name}`} fill={false} width={80} height={80} className="size-full" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="surface p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-3xl font-extrabold tracking-tight">{pet.name}</h1>
                  <Badge variant="secondary">{PET_TYPE_LABELS[pet.type]}</Badge>
                </div>
                <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="size-4" /> {pet.city}, {pet.department} · {pet.country}
                  {pet.zone ? ` · ${pet.zone}` : ''}
                </p>
              </div>
              {pet.rewardAmount ? (
                <div className="rounded-xl bg-accent px-4 py-2 text-right">
                  <p className="flex items-center gap-1 text-xs font-medium text-accent-foreground/80">
                    <Coins className="size-3.5" /> Recompensa
                  </p>
                  <p className="text-lg font-bold text-accent-foreground">
                    {formatCurrency(pet.rewardAmount, pet.rewardCurrency ?? 'COP')}
                  </p>
                </div>
              ) : null}
            </div>

            <Separator className="my-5" />

            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Raza</dt>
                <dd className="font-semibold">{pet.breed ?? 'No especificada'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Tamaño</dt>
                <dd className="font-semibold">{PET_SIZE_LABELS[pet.size]}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Color</dt>
                <dd className="font-semibold">{pet.color}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Sexo</dt>
                <dd className="font-semibold">{PET_SEX_LABELS[pet.sex]}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Edad</dt>
                <dd className="font-semibold">{pet.age ?? 'No especificada'}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Desaparición</dt>
                <dd className="font-semibold">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5" /> {formatDate(pet.lostAt, 'd MMM yyyy · HH:mm')}
                  </span>
                </dd>
              </div>
              {pet.approximateTime && (
                <div>
                  <dt className="text-xs text-muted-foreground">Momento</dt>
                  <dd className="font-semibold">{pet.approximateTime}</dd>
                </div>
              )}
              {pet.characteristics && (
                <div className="col-span-2 sm:col-span-3">
                  <dt className="text-xs text-muted-foreground">Características</dt>
                  <dd className="font-semibold">{pet.characteristics}</dd>
                </div>
              )}
            </dl>

            <Separator className="my-5" />
            <h2 className="mb-2 font-bold">Historia</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{pet.description}</p>
          </section>

          <section className="surface p-5 md:p-6">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
              <MapPin className="size-5 text-primary" /> Última ubicación conocida
            </h2>
            <div className="h-80">
              <PetMap pets={[pet]} center={[pet.latitude, pet.longitude]} zoom={14} />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Coordenadas: {pet.latitude.toFixed(5)}, {pet.longitude.toFixed(5)}
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-xl font-bold">Avistamientos reportados</h2>
            {sightingsQuery.isPending && <Skeleton className="h-24 w-full rounded-xl" />}
            {!sightingsQuery.isPending && sightings.length === 0 && (
              <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                  Aún no hay avistamientos reportados. ¡Tú puedes ser el primero en ayudar!
                </CardContent>
              </Card>
            )}
            {sightings.map((sighting) => (
              <Card key={sighting.id}>
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                  {sighting.photoUrl && (
                    <div className="relative h-24 w-28 shrink-0 overflow-hidden rounded-lg">
                      <PetImage src={sighting.photoUrl} alt="Foto del avistamiento" fill={false} width={112} height={96} className="size-full" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{sighting.reporterName}</p>
                      <SightingStatusBadge status={sighting.status} />
                      <span className="text-xs text-muted-foreground">{formatDate(sighting.seenAt)}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{sighting.description}</p>
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="size-3.5" />
                      {sighting.city ?? 'Ciudad no indicada'}
                      {sighting.zone ? ` · ${sighting.zone}` : ''}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </section>

          <section className="surface p-5 md:p-6">
            <h2 className="mb-1 text-xl font-bold">Reporta un avistamiento</h2>
            <p className="mb-5 text-sm text-muted-foreground">
              Si la viste, tu información puede ser clave para reencontrarla.
            </p>
            <SightingForm petId={pet.id} pet={pet} />
          </section>
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserRound className="size-5 text-primary" /> Contacto
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="font-semibold">{pet.contactName ?? pet.owner.name}</p>
              {pet.contactPhone && (
                <a href={`tel:${pet.contactPhone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-primary hover:underline">
                  <Phone className="size-4" /> {pet.contactPhone}
                </a>
              )}
              {pet.contactEmail && (
                <a href={`mailto:${pet.contactEmail}`} className="flex items-center gap-2 break-all text-primary hover:underline">
                  <Mail className="size-4" /> {pet.contactEmail}
                </a>
              )}
              {!pet.contactPhone && !pet.contactEmail && (
                <p className="text-muted-foreground">El dueño prefirió contactar por mensaje.</p>
              )}
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Ruler className="size-4" /> Publicado el {formatDate(pet.createdAt)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Envía un mensaje al dueño</CardTitle>
            </CardHeader>
            <CardContent>
              <MessageForm petId={pet.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Conversación</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {messages.length === 0 && (
                <p className="text-sm text-muted-foreground">Todavía no hay mensajes en este caso.</p>
              )}
              {messages.map((message) => (
                <div key={message.id} className="rounded-lg bg-muted/60 p-3 text-sm">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="font-semibold">{message.isFromOwner ? 'El dueño' : (message.senderName ?? 'Anónimo')}</span>
                    <span className="text-xs text-muted-foreground">{formatDate(message.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-line text-muted-foreground">{message.body}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
