'use client';

import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  MapPin,
  Pencil,
  PlusCircle,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  PET_STATUS_LABELS,
  SIGHTING_STATUS_LABELS,
  type PetDto,
  type PetStatus,
  type SightingStatus,
} from '@petfinder/shared';
import { RequireAuth } from '@/components/auth/require-auth';
import { PetForm } from '@/components/pets/pet-form';
import { PetStatusBadge, SightingStatusBadge } from '@/components/pets/status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { petsApi, sightingsApi, usersApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { cn, formatDate, getErrorMessage } from '@/lib/utils';

const PAGE_PARAMS = { page: 1, limit: 50 };

type Tab = 'posts' | 'sightings';

function MisCasosContent() {
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<Tab>('posts');
  const [editingPet, setEditingPet] = React.useState<PetDto | null>(null);

  const postsQuery = useQuery({
    queryKey: queryKeys.users.posts(PAGE_PARAMS),
    queryFn: () => usersApi.getMyPosts(PAGE_PARAMS),
  });
  const sightingsQuery = useQuery({
    queryKey: queryKeys.users.sightings(PAGE_PARAMS),
    queryFn: () => usersApi.getMySightings(PAGE_PARAMS),
  });

  const invalidateCases = () => {
    void queryClient.invalidateQueries({ queryKey: ['users', 'me', 'posts'] });
    void queryClient.invalidateQueries({ queryKey: ['users', 'me', 'sightings'] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.pets.all });
    void queryClient.invalidateQueries({ queryKey: queryKeys.sightings.all });
  };

  const petStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PetStatus }) => petsApi.updateStatus(id, status),
    onSuccess: (_pet, variables) => {
      toast.success(`Estado actualizado a «${PET_STATUS_LABELS[variables.status]}».`);
      invalidateCases();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const sightingStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: SightingStatus }) =>
      sightingsApi.updateStatus(id, status),
    onSuccess: (_sighting, variables) => {
      toast.success(`Avistamiento marcado como «${SIGHTING_STATUS_LABELS[variables.status]}».`);
      invalidateCases();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const posts = postsQuery.data?.items ?? [];
  const sightings = sightingsQuery.data?.items ?? [];
  const isLoading = tab === 'posts' ? postsQuery.isPending : sightingsQuery.isPending;
  const isError = tab === 'posts' ? postsQuery.isError : sightingsQuery.isError;

  return (
    <div className="container space-y-6 py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Panel</p>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Mis casos</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Administra tus publicaciones y los avistamientos que has reportado.
          </p>
        </div>
        <Button asChild><Link href="/reportar"><PlusCircle /> Nuevo caso</Link></Button>
      </div>

      <div role="tablist" aria-label="Tipo de casos" className="flex gap-2 border-b">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'posts'}
          onClick={() => setTab('posts')}
          className={cn(
            '-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition-colors',
            tab === 'posts'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          Mis publicaciones ({postsQuery.data?.meta.total ?? 0})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'sightings'}
          onClick={() => setTab('sightings')}
          className={cn(
            '-mb-px border-b-2 px-4 py-3 text-sm font-semibold transition-colors',
            tab === 'sightings'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground',
          )}
        >
          Mis avistamientos ({sightingsQuery.data?.meta.total ?? 0})
        </button>
      </div>

      <div role="tabpanel">
        {isLoading && (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-44 w-full rounded-2xl" />)}
          </div>
        )}

        {!isLoading && isError && (
          <Card>
            <CardContent className="p-8 text-center text-sm text-muted-foreground">
              No pudimos cargar tus casos. Intenta de nuevo más tarde.
            </CardContent>
          </Card>
        )}

        {!isLoading && !isError && tab === 'posts' && posts.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <PlusCircle className="size-10 text-muted-foreground" />
              <p className="text-lg font-bold">Aún no has publicado casos</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Publica el caso de tu mascota para que la comunidad pueda ayudarte.
              </p>
              <Button asChild><Link href="/reportar">Reportar mascota</Link></Button>
            </CardContent>
          </Card>
        )}

        {!isLoading && !isError && tab === 'sightings' && sightings.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <Eye className="size-10 text-muted-foreground" />
              <p className="text-lg font-bold">No has reportado avistamientos</p>
              <p className="max-w-md text-sm text-muted-foreground">Tu reporte puede ayudar a reencontrar una mascota.</p>
              <Button asChild><Link href="/avistamientos/nuevo">Reportar avistamiento</Link></Button>
            </CardContent>
          </Card>
        )}

        {tab === 'posts' && posts.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((pet) => (
              <Card key={pet.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{pet.name}</h2>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3.5" /> {pet.city}, {pet.department}
                      </p>
                    </div>
                    <PetStatusBadge status={pet.status} />
                  </div>
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="size-3.5" /> Desaparecida el {formatDate(pet.lostAt)}
                  </p>
                  <p className="line-clamp-2 text-sm text-muted-foreground">{pet.description}</p>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/mascotas/${pet.slug}`}><Eye /> Ver</Link>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingPet(pet)}>
                      <Pencil /> Editar
                    </Button>
                    {pet.status !== 'ENCONTRADA' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={petStatusMutation.isPending}
                        onClick={() => petStatusMutation.mutate({ id: pet.id, status: 'ENCONTRADA' })}
                      >
                        <CheckCircle2 /> Marcar encontrada
                      </Button>
                    )}
                    {pet.status !== 'CERRADA' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={petStatusMutation.isPending}
                        onClick={() => petStatusMutation.mutate({ id: pet.id, status: 'CERRADA' })}
                      >
                        <XCircle /> Cerrar caso
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === 'sightings' && sightings.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            {sightings.map((sighting) => (
              <Card key={sighting.id}>
                <CardContent className="space-y-4 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-bold">{sighting.reporterName}</h2>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground">
                        <MapPin className="size-3.5" /> {sighting.city ?? 'Sin ciudad'}
                      </p>
                    </div>
                    <SightingStatusBadge status={sighting.status} />
                  </div>
                  <p className="line-clamp-3 text-sm text-muted-foreground">{sighting.description}</p>
                  <p className="text-xs text-muted-foreground">Visto el {formatDate(sighting.seenAt)}</p>
                  <div className="flex flex-wrap gap-2">
                    {(['PENDIENTE', 'CONFIRMADO', 'DESCARTADO'] as const).map((status) => (
                      <Button
                        key={status}
                        size="sm"
                        variant={sighting.status === status ? 'default' : 'outline'}
                        disabled={sightingStatusMutation.isPending || sighting.status === status}
                        onClick={() => sightingStatusMutation.mutate({ id: sighting.id, status })}
                      >
                        {SIGHTING_STATUS_LABELS[status]}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={Boolean(editingPet)} onOpenChange={(open) => { if (!open) setEditingPet(null); }}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Editar caso</DialogTitle>
            <DialogDescription>Actualiza los datos y guarda los cambios.</DialogDescription>
          </DialogHeader>
          {editingPet && (
            <PetForm
              mode="edit"
              pet={editingPet}
              onCancel={() => setEditingPet(null)}
              onSuccess={() => {
                setEditingPet(null);
                invalidateCases();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function MisCasosPage() {
  return (
    <RequireAuth>
      <MisCasosContent />
    </RequireAuth>
  );
}
