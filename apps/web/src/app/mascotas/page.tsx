'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { MapPinned, PawPrint, SearchX, X } from 'lucide-react';
import {
  PetFilters,
  type PetFilterValues,
} from '@/components/pets/pet-filters';
import { PetCard } from '@/components/pets/pet-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { petsApi, type ListPetsParams } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { getErrorMessage } from '@/lib/utils';

const PetMap = dynamic(
  () => import('@/components/pets/pet-map').then((module) => module.PetMap),
  { ssr: false, loading: () => <Skeleton className="h-full w-full rounded-xl" /> },
);

const initialFilters: PetFilterValues = {
  q: '',
  type: '',
  size: '',
  status: 'DESAPARECIDA',
  city: '',
  department: '',
  radiusKm: 50,
};

export default function MascotasPage() {
  const [filters, setFilters] = React.useState<PetFilterValues>(initialFilters);
  const [page, setPage] = React.useState(1);
  const [selectedPetId, setSelectedPetId] = React.useState<string | null>(null);
  const [showMobileMap, setShowMobileMap] = React.useState(false);

  const params = React.useMemo<ListPetsParams>(
    () => ({
      q: filters.q || undefined,
      type: filters.type || undefined,
      size: filters.size || undefined,
      status: filters.status || undefined,
      city: filters.city || undefined,
      department: filters.department || undefined,
      latitude: filters.latitude,
      longitude: filters.longitude,
      radiusKm: filters.radiusKm,
      page,
      limit: 12,
    }),
    [filters, page],
  );

  const petsQuery = useQuery({
    queryKey: queryKeys.pets.list(params),
    queryFn: () => petsApi.list(params),
    placeholderData: keepPreviousData,
  });

  const pets = petsQuery.data?.items ?? [];
  const meta = petsQuery.data?.meta;

  const updateFilters = (next: PetFilterValues) => {
    setFilters(next);
    setPage(1);
  };

  const selectPet = (id: string) => {
    setSelectedPetId(id);
    window.requestAnimationFrame(() => {
      document.getElementById(`pet-card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  return (
    <div className="container space-y-6 py-8 md:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Buscador</p>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Mascotas desaparecidas</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Filtra por zona y características. Si reconoces a alguno, reporta un avistamiento.
          </p>
        </div>
        <Button className="lg:hidden" variant="outline" onClick={() => setShowMobileMap(true)}>
          <MapPinned /> Ver en mapa
        </Button>
      </div>

      <PetFilters
        value={filters}
        onChange={updateFilters}
        onSubmit={() => setPage(1)}
        onReset={() => {
          setFilters(initialFilters);
          setPage(1);
          setSelectedPetId(null);
        }}
        isFetching={petsQuery.isFetching}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {petsQuery.isFetching
                ? 'Buscando resultados…'
                : meta
                  ? `${meta.total} ${meta.total === 1 ? 'resultado' : 'resultados'} · página ${meta.page} de ${Math.max(meta.totalPages, 1)}`
                  : 'Resultados de la búsqueda'}
            </p>
            {selectedPetId && (
              <Button variant="ghost" size="sm" onClick={() => setSelectedPetId(null)}>
                <X /> Quitar selección
              </Button>
            )}
          </div>

          {petsQuery.isPending && (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-80 w-full rounded-2xl" />
              ))}
            </div>
          )}

          {petsQuery.isError && (
            <div className="surface flex flex-col items-center gap-3 p-8 text-center">
              <SearchX className="size-9 text-destructive" />
              <p className="font-semibold">No pudimos cargar los resultados</p>
              <p className="text-sm text-muted-foreground">{getErrorMessage(petsQuery.error)}</p>
              <Button variant="outline" onClick={() => void petsQuery.refetch()}>Reintentar</Button>
            </div>
          )}

          {!petsQuery.isPending && !petsQuery.isError && pets.length === 0 && (
            <div className="surface flex flex-col items-center gap-3 p-10 text-center">
              <PawPrint className="size-10 text-muted-foreground" />
              <p className="text-lg font-bold">No encontramos mascotas con esos filtros</p>
              <p className="max-w-md text-sm text-muted-foreground">
                Prueba ampliando el radio de búsqueda o quitando algún filtro.
              </p>
              <Button variant="outline" onClick={() => updateFilters(initialFilters)}>Limpiar filtros</Button>
            </div>
          )}

          {pets.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {pets.map((pet) => (
                <PetCard
                  key={pet.id}
                  pet={pet}
                  highlighted={pet.id === selectedPetId}
                  onSelect={selectPet}
                />
              ))}
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <nav className="flex items-center justify-center gap-3" aria-label="Paginación">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                {page} / {meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((value) => Math.min(meta.totalPages, value + 1))}
              >
                Siguiente
              </Button>
            </nav>
          )}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-20 h-[calc(100vh-6rem)] overflow-hidden rounded-2xl border bg-card shadow-card">
            <PetMap pets={pets} onSelectPet={selectPet} selectedPetId={selectedPetId} />
          </div>
        </aside>
      </div>

      {showMobileMap && (
        <div className="fixed inset-0 z-50 flex flex-col bg-background p-3 lg:hidden" role="dialog" aria-label="Mapa de resultados">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-bold">Mapa de resultados</p>
            <Button variant="outline" size="sm" onClick={() => setShowMobileMap(false)}>
              <X /> Cerrar
            </Button>
          </div>
          <div className="flex-1 overflow-hidden rounded-2xl border bg-card">
            <PetMap pets={pets} onSelectPet={(id) => { selectPet(id); setShowMobileMap(false); }} selectedPetId={selectedPetId} />
          </div>
        </div>
      )}
    </div>
  );
}
