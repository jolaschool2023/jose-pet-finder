import Link from 'next/link';
import { PawPrint } from 'lucide-react';

export function SiteFooter() {
  return (
    <footer className="border-t bg-card/60">
      <div className="container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <PawPrint className="size-4" />
            </span>
            PetFinder
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">
            Una comunidad que ayuda a reunir a las mascotas desaparecidas con sus familias.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold">Explora</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link href="/mascotas" className="hover:text-primary">Mascotas desaparecidas</Link></li>
            <li><Link href="/avistamientos" className="hover:text-primary">Avistamientos recientes</Link></li>
            <li><Link href="/reportar" className="hover:text-primary">Reportar una mascota</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold">Tu cuenta</h2>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link href="/login" className="hover:text-primary">Ingresar</Link></li>
            <li><Link href="/registro" className="hover:text-primary">Crear cuenta</Link></li>
            <li><Link href="/perfil" className="hover:text-primary">Mi perfil</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold">Cómo funciona</h2>
          <ol className="space-y-2 text-sm text-muted-foreground">
            <li>1. Publica el caso de tu mascota.</li>
            <li>2. La comunidad reporta avistamientos.</li>
            <li>3. Recibe alertas y reencuéntrense.</li>
          </ol>
        </div>
      </div>
      <div className="border-t py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} PetFinder. Hecho con cariño para nuestras mascotas.
      </div>
    </footer>
  );
}
