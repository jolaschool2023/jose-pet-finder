import Link from 'next/link';
import { ArrowRight, BellRing, HeartHandshake, MapPinned, PawPrint, Search, ShieldCheck } from 'lucide-react';
import { RecentPets } from '@/components/pets/recent-pets';
import { Button } from '@/components/ui/button';

const steps = [
  {
    icon: PawPrint,
    title: 'Publica el caso',
    description: 'Sube una foto y cuenta los detalles de tu mascota desaparecida en pocos minutos.',
  },
  {
    icon: MapPinned,
    title: 'Señala la zona',
    description: 'Marca en el mapa dónde la viste por última vez para enfocar la búsqueda.',
  },
  {
    icon: BellRing,
    title: 'Recibe avisos',
    description: 'La comunidad reporta avistamientos y tú recibes una notificación de inmediato.',
  },
];

const highlights = [
  { value: 'Gratis', label: 'Publicar un caso' },
  { value: '3 pasos', label: 'Para empezar' },
  { value: 'En vivo', label: 'Alertas y mapas' },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden border-b bg-gradient-to-br from-accent via-background to-secondary">
        <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="container relative grid gap-10 py-16 md:py-24 lg:grid-cols-2 lg:items-center">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-semibold text-primary shadow-sm">
              <HeartHandshake className="size-4" /> Comunidad que ayuda a reencontrar
            </span>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              Tu mascota desapareció.{' '}
              <span className="bg-gradient-to-r from-primary to-emerald-600 bg-clip-text text-transparent">
                No estás solo.
              </span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Publica su caso, comparte avistamientos y conecta con personas que pueden ayudarte a llevarla de vuelta a casa.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/reportar"><PawPrint /> Reportar una mascota desaparecida</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/avistamientos"><Search /> Ver avistamientos</Link>
              </Button>
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="size-4 text-success" /> Tu información de contacto solo se muestra en tu caso.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-md">
            <div className="surface rotate-2 space-y-4 p-6">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-accent text-primary">
                  <PawPrint className="size-5" />
                </span>
                <div>
                  <p className="font-bold">Luna fue vista</p>
                  <p className="text-xs text-muted-foreground">Hace 12 minutos · Bogotá</p>
                </div>
              </div>
              <div className="rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">
                «La vi cerca del parque, corría hacia la carrera 7. Le puse una foto al reporte.»
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><MapPinned className="size-3.5" /> Ubicación adjunta</span>
                <span className="font-semibold text-success">Avistamiento confirmado</span>
              </div>
            </div>
            <div className="surface absolute -bottom-6 -left-4 hidden w-56 rotate-[-4deg] p-4 sm:block">
              <p className="text-xs text-muted-foreground">Comunidad</p>
              <p className="text-2xl font-extrabold text-primary">24/7</p>
              <p className="text-xs text-muted-foreground">siempre atenta a ayudar</p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b bg-card/70">
        <div className="container grid grid-cols-3 gap-4 py-8 text-center">
          {highlights.map((item) => (
            <div key={item.label}>
              <p className="text-xl font-extrabold text-primary md:text-2xl">{item.value}</p>
              <p className="text-xs text-muted-foreground md:text-sm">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container page-section">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">Cómo funciona</p>
          <h2 className="text-3xl font-extrabold tracking-tight">Tres pasos para empezar a buscar</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((step, index) => (
            <div key={step.title} className="surface p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <step.icon className="size-5" />
                </span>
                <span className="text-3xl font-black text-muted/80">0{index + 1}</span>
              </div>
              <h3 className="text-lg font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      <RecentPets />

      <section className="container pb-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-emerald-700 px-6 py-12 text-center text-primary-foreground md:px-12">
          <PawPrint className="mx-auto mb-4 size-10 opacity-80" />
          <h2 className="text-3xl font-extrabold tracking-tight">¿Viste una mascota perdida?</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-primary-foreground/90 md:text-base">
            Un avistamiento puede cambiarlo todo. Comparte lo que viste, incluso si no sabes de quién es.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" variant="secondary">
              <Link href="/avistamientos/nuevo">Reportar avistamiento <ArrowRight /></Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10">
              <Link href="/mascotas">Explorar mascotas</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
