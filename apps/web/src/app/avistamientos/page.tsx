'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Camera, MapPin, PawPrint, PlusCircle } from 'lucide-react';
import { PetImage } from '@/components/pets/pet-image';
import { SightingStatusBadge } from '@/components/pets/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { sightingsApi } from '@/lib/api';
import { formatDate, getErrorMessage } from '@/lib/utils';

export default function AvistamientosPage() {
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: ['sightings', 'recent'],
    queryFn: () => sightingsApi.list({ limit: 20 }),
  });

  const sightings = data?.items ?? [];

  return (
    <div className="container space-y-6 py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Comunidad alerta</p>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Avistamientos recientes</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Revisa los reportes de la comunidad. Si reconoces a una mascota, contacta con su dueño.
          </p>
        </div>
        <Button asChild><Link href="/avistamientos/nuevo"><PlusCircle /> Reportar avistamiento</Link></Button>
      </div>

      {isPending && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-40 w-full rounded-2xl" />)}
        </div>
      )}

      {isError && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <PawPrint className="size-9 text-muted-foreground" />
            <p className="font-semibold">No pudimos cargar los avistamientos</p>
            <p className="text-sm text-muted-foreground">{getErrorMessage(error)}</p>
            <Button variant="outline" onClick={() => void refetch()}>Reintentar</Button>
          </CardContent>
        </Card>
      )}

      {!isPending && !isError && sightings.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <Camera className="size-10 text-muted-foreground" />
            <p className="text-lg font-bold">Aún no hay avistamientos</p>
            <p className="max-w-md text-sm text-muted-foreground">Sé la primera persona en compartir uno.</p>
            <Button asChild><Link href="/avistamientos/nuevo">Reportar avistamiento</Link></Button>
          </CardContent>
        </Card>
      )}

      {sightings.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {sightings.map((sighting) => (
            <Card key={sighting.id} className="overflow-hidden">
              <CardContent className="flex gap-4 p-4">
                {sighting.photoUrl ? (
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-xl">
                    <PetImage src={sighting.photoUrl} alt="Foto del avistamiento" fill={false} width={96} height={96} className="size-full" />
                  </div>
                ) : (
                  <div className="flex size-24 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <PawPrint className="size-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold">{sighting.reporterName}</p>
                    <SightingStatusBadge status={sighting.status} />
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{sighting.description}</p>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" />
                    {sighting.city ?? 'Sin ciudad'} · {formatDate(sighting.seenAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
