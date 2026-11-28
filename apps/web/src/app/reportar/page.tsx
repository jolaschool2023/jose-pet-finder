import { RequireAuth } from '@/components/auth/require-auth';
import { PetForm } from '@/components/pets/pet-form';

export default function ReportarPage() {
  return (
    <RequireAuth>
      <div className="container space-y-6 py-8 md:py-10">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">Nuevo caso</p>
          <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Reporta una mascota desaparecida</h1>
          <p className="mt-2 text-muted-foreground">
            Completa los datos con el mayor detalle posible. Tu caso aparecerá en el buscador y en el mapa.
          </p>
        </div>
        <PetForm mode="create" />
      </div>
    </RequireAuth>
  );
}
