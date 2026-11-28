'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { PetCard } from '@/components/pets/pet-card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { petsApi } from '@/lib/api';

export function RecentPets() {
  const { data, isPending, isError } = useQuery({
    queryKey: ['pets', 'recent'],
    queryFn: () => petsApi.list({ limit: 6 }),
  });

  const pets = data?.items ?? [];

  return (
    <section className="container page-section">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">Casos recientes</p>
          <h2 className="text-3xl font-extrabold tracking-tight">Mascotas que buscan volver a casa</h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Cada publicación es una oportunidad. Mira si reconoces a alguno de estos peludos.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/mascotas">Ver todos los casos <ArrowRight /></Link>
        </Button>
      </div>

      {isPending && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-80 w-full rounded-2xl" />
          ))}
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          No pudimos cargar los casos recientes. Intenta de nuevo más tarde.
        </div>
      )}

      {!isPending && !isError && pets.length === 0 && (
        <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
          Por ahora no hay casos publicados. Sé la primera persona en reportar uno.
        </div>
      )}

      {pets.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => <PetCard key={pet.id} pet={pet} />)}
        </div>
      )}
    </section>
  );
}
