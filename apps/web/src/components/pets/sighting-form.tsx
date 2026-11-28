'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { CheckCircle2, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  createSightingSchema,
  PET_TYPES,
  PET_TYPE_LABELS,
  type CreateSightingInput,
  type PetDto,
  type PetType,
  type SightingDto,
} from '@petfinder/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { PetImage } from '@/components/pets/pet-image';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { sightingsApi, uploadsApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import { cn, getErrorMessage, toDateTimeLocal, toIsoDateTime } from '@/lib/utils';

const LocationPicker = dynamic(
  () => import('@/components/pets/location-picker').then((module) => module.LocationPicker),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded-xl" /> },
);

type SightingFormValues = z.input<typeof createSightingSchema>;

interface SightingFormProps {
  petId?: string;
  pet?: PetDto;
  onSuccess?: (sighting: SightingDto) => void;
  className?: string;
}

export function SightingForm({ petId, pet, onSuccess, className }: SightingFormProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [created, setCreated] = React.useState<SightingDto | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const defaults = React.useMemo<SightingFormValues>(
    () => ({
      petId: petId ?? '',
      reporterName: user?.name ?? '',
      reporterPhone: user?.phone ?? '',
      reporterEmail: user?.email ?? '',
      species: pet?.type,
      color: '',
      description: '',
      latitude: pet?.latitude,
      longitude: pet?.longitude,
      city: pet?.city ?? '',
      zone: '',
      seenAt: new Date().toISOString(),
      photoUrl: '',
    }),
    [petId, pet, user],
  );

  const form = useForm<SightingFormValues>({
    resolver: zodResolver(createSightingSchema),
    defaultValues: defaults,
  });

  React.useEffect(() => {
    form.reset(defaults);
  }, [defaults, form]);

  const latitude = form.watch('latitude');
  const longitude = form.watch('longitude');
  const photoUrl = form.watch('photoUrl') ?? '';
  const rootError = form.formState.errors.root?.message;

  const uploadPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadsApi.uploadImage(file);
      form.setValue('photoUrl', result.url, { shouldDirty: true });
      toast.success('Foto agregada al reporte.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: SightingFormValues) => {
    try {
      const payload: CreateSightingInput = {
        petId: values.petId || undefined,
        reporterName: values.reporterName,
        reporterPhone: values.reporterPhone || undefined,
        reporterEmail: values.reporterEmail || undefined,
        species: values.species,
        color: values.color || undefined,
        description: values.description,
        latitude: values.latitude,
        longitude: values.longitude,
        city: values.city || undefined,
        zone: values.zone || undefined,
        seenAt: toIsoDateTime(values.seenAt),
        photoUrl: values.photoUrl || undefined,
      };
      const sighting = await sightingsApi.create(payload);
      setCreated(sighting);
      toast.success('¡Gracias! Tu avistamiento fue registrado.');
      queryClient.invalidateQueries({ queryKey: queryKeys.sightings.all });
      if (values.petId) {
        queryClient.invalidateQueries({ queryKey: queryKeys.sightings.byPet(values.petId) });
      }
      onSuccess?.(sighting);
    } catch (error) {
      const message = getErrorMessage(error);
      form.setError('root', { message });
      toast.error(message);
    }
  };

  if (created) {
    return (
      <div className="surface flex flex-col items-center gap-3 p-8 text-center" role="status">
        <CheckCircle2 className="size-12 text-success" />
        <h2 className="text-xl font-bold">Reporte enviado</h2>
        <p className="max-w-md text-sm text-muted-foreground">
          Gracias por ayudar. Tu avistamiento quedó registrado y el dueño podrá verlo.
        </p>
        {pet?.slug && (
          <Button asChild variant="outline">
            <Link href={`/mascotas/${pet.slug}`}>Ver la mascota</Link>
          </Button>
        )}
        <Button variant="ghost" onClick={() => setCreated(null)}>
          Reportar otro avistamiento
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={cn('surface space-y-6 p-5 md:p-6', className)} noValidate>
        <div>
          <h2 className="text-lg font-bold">Datos del avistamiento</h2>
          <p className="text-sm text-muted-foreground">Cuéntanos qué viste y cuándo fue.</p>
        </div>

        {petId && (
          <p className="rounded-lg bg-secondary p-3 text-sm text-secondary-foreground">
            Estás reportando un avistamiento de{' '}
            <strong>{pet?.name ?? 'esta mascota'}</strong>.
          </p>
        )}

        {!petId && (
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="species"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Especie *</FormLabel>
                  <Select
                    value={field.value ?? ''}
                    onValueChange={(value) => field.onChange(value === '' ? undefined : (value as PetType))}
                  >
                    <FormControl><SelectTrigger><SelectValue placeholder="Selecciona una especie" /></SelectTrigger></FormControl>
                    <SelectContent>
                      {PET_TYPES.map((type) => <SelectItem key={type} value={type}>{PET_TYPE_LABELS[type]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="color"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Color</FormLabel>
                  <FormControl><Input placeholder="Ej. Blanco con manchas" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>¿Qué viste? *</FormLabel>
              <FormControl>
                <Textarea rows={4} placeholder="Describe a la mascota, su comportamiento y las circunstancias…" {...field} />
              </FormControl>
              <FormDescription>Mínimo 10 caracteres.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="seenAt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>¿Cuándo la viste? *</FormLabel>
                <FormControl>
                  <Input
                    type="datetime-local"
                    value={toDateTimeLocal(field.value)}
                    onChange={(event) => field.onChange(toIsoDateTime(event.target.value))}
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Ciudad</FormLabel>
                <FormControl><Input placeholder="Ej. Bogotá" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <LocationPicker
          latitude={latitude}
          longitude={longitude}
          onChange={(nextLatitude, nextLongitude) => {
            form.setValue('latitude', nextLatitude, { shouldDirty: true });
            form.setValue('longitude', nextLongitude, { shouldDirty: true });
          }}
        />
        <p className="text-xs text-muted-foreground">La ubicación es opcional, pero ayuda mucho a ubicar el caso.</p>

        <div className="space-y-2">
          <p className="text-sm font-medium">Foto del avistamiento (opcional)</p>
          {photoUrl ? (
            <div className="relative h-40 w-56 overflow-hidden rounded-xl border">
              <PetImage src={photoUrl} alt="Foto del avistamiento" fill={false} width={224} height={160} className="h-full w-full" />
              <button
                type="button"
                onClick={() => form.setValue('photoUrl', '', { shouldDirty: true })}
                className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 text-destructive"
                aria-label="Quitar foto"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ) : (
            <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground hover:border-primary hover:text-primary">
              {uploading ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
              <span>{uploading ? 'Subiendo…' : 'Agregar una foto'}</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void uploadPhoto(event)} />
            </label>
          )}
          <FormField
            control={form.control}
            name="photoUrl"
            render={() => <FormItem><FormMessage /></FormItem>}
          />
        </div>

        <div className="border-t pt-5">
          <h3 className="mb-4 font-bold">Tus datos de contacto</h3>
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="reporterName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre *</FormLabel>
                  <FormControl><Input autoComplete="name" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reporterPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono</FormLabel>
                  <FormControl><Input type="tel" autoComplete="tel" placeholder="+57 300 123 4567" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reporterEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correo</FormLabel>
                  <FormControl><Input type="email" autoComplete="email" placeholder="tu@correo.com" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Deja al menos un medio de contacto: teléfono o correo.</p>
        </div>

        {rootError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{rootError}</p>
        )}

        <div className="flex justify-end">
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? 'Enviando…' : 'Enviar avistamiento'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
