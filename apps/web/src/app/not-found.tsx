import Link from 'next/link';
import { PawPrint } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="container flex min-h-[60vh] flex-col items-center justify-center gap-4 py-12 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent text-primary">
        <PawPrint className="size-8" />
      </span>
      <p className="text-sm font-bold uppercase tracking-widest text-primary">Error 404</p>
      <h1 className="text-3xl font-extrabold">No encontramos esta página</h1>
      <p className="max-w-md text-muted-foreground">
        Quizá el enlace cambió o la mascota ya no está en esta dirección. Vuelve al inicio y sigue buscando.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild><Link href="/">Ir al inicio</Link></Button>
        <Button asChild variant="outline"><Link href="/mascotas">Buscar mascotas</Link></Button>
      </div>
    </div>
  );
}
