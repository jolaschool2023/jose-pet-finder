'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Info } from 'lucide-react';
import { SightingForm } from '@/components/pets/sighting-form';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

function NewSightingForm() {
  const searchParams = useSearchParams();
  const petId = searchParams.get('petId') || undefined;
  return <SightingForm petId={petId} />;
}

export default function NuevoAvistamientoPage() {
  return (
    <div className="container max-w-4xl space-y-6 py-8 md:py-10">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Ayuda a la comunidad</p>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Reportar un avistamiento</h1>
        <p className="mt-2 text-muted-foreground">
          No necesitas tener una cuenta. Cuéntanos qué viste y dónde, y ayudarás a reunir a una familia.
        </p>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-secondary/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-start gap-2 text-sm text-secondary-foreground">
          <Info className="mt-0.5 size-4 shrink-0" />
          Si buscas una mascota en particular, puedes explorar los casos activos y reportar desde su ficha.
        </p>
        <Button asChild variant="outline" size="sm">
          <Link href="/mascotas">Ver mascotas</Link>
        </Button>
      </div>

      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <NewSightingForm />
      </Suspense>
    </div>
  );
}
