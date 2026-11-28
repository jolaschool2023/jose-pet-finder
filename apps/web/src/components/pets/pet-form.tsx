'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Resolver } from 'react-hook-form';
import type { z } from 'zod';
import { toast } from 'sonner';
import {
  createPetSchema,
  DEFAULT_MAP_CENTER,
  PET_SEXES,
  PET_SEX_LABELS,
  PET_SIZES,
  PET_SIZE_LABELS,
  PET_TYPES,
  PET_TYPE_LABELS,
  type CreatePetInput,
  type PetDto,
} from '@petfinder/shared';
import { ImageUploader } from '@/components/pets/image-uploader';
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
import { petsApi } from '@/lib/api';
import { cn, getErrorMessage, toDateTimeLocal, toIsoDateTime } from '@/lib/utils';

const LocationPicker = dynamic(
  () => import('@/components/pets/location-picker').then((module) => module.LocationPicker),
  { ssr: false, loading: () => <Skeleton className="h-72 w-full rounded-xl" /> },
);

type PetFormValues = z.input<typeof createPetSchema>;

interface PetFormProps {
  mode?: 'create' | 'edit';
  pet?: PetDto;
  onSuccess?: (pet: PetDto) => void;
  onCancel?: () => void;
  className?: string;
}

function emptyValues(): PetFormValues {
  return {
    name: '',
    type: 'PERRO',
    breed: '',
    size: 'MEDIANO',
    color: '',
    characteristics: '',
    sex: 'DESCONOCIDO',
    age: '',
    mainPhotoUrl: '',
    additionalPhotoUrls: [],
    lostAt: new Date().toISOString(),
    approximateTime: '',
    country: 'Colombia',
    department: '',
    city: '',
    zone: '',
    latitude: DEFAULT_MAP_CENTER.latitude,
    longitude: DEFAULT_MAP_CENTER.longitude,
    description: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    rewardAmount: undefined,
    rewardCurrency: 'COP',
  };
}

function valuesFromPet(pet: PetDto): PetFormValues {
  return {
    name: pet.name,
    type: pet.type,
    breed: pet.breed ?? '',
    size: pet.size,
    color: pet.color,
    characteristics: pet.characteristics ?? '',
    sex: pet.sex,
    age: pet.age ?? '',
    mainPhotoUrl: pet.mainPhotoUrl,
    additionalPhotoUrls: [...pet.additionalPhotoUrls],
    lostAt: pet.lostAt,
    approximateTime: pet.approximateTime ?? '',
    country: pet.country,
    department: pet.department,
    city: pet.city,
    zone: pet.zone ?? '',
    latitude: pet.latitude,
    longitude: pet.longitude,
    description: pet.description,
    contactName: pet.contactName ?? '',
    contactPhone: pet.contactPhone ?? '',
    contactEmail: pet.contactEmail ?? '',
    rewardAmount: pet.rewardAmount ?? undefined,
    rewardCurrency: pet.rewardCurrency ?? 'COP',
  };
}

function toApiInput(values: PetFormValues): CreatePetInput {
  return {
    name: values.name.trim(),
    type: values.type,
    breed: values.breed || undefined,
    size: values.size,
    color: values.color.trim(),
    characteristics: values.characteristics || undefined,
    sex: values.sex,
    age: values.age || undefined,
    mainPhotoUrl: values.mainPhotoUrl,
    additionalPhotoUrls: values.additionalPhotoUrls ?? [],
    lostAt: toIsoDateTime(values.lostAt),
    approximateTime: values.approximateTime || undefined,
    country: values.country.trim(),
    department: values.department.trim(),
    city: values.city.trim(),
    zone: values.zone || undefined,
    latitude: values.latitude,
    longitude: values.longitude,
    description: values.description.trim(),
    contactName: values.contactName || undefined,
    contactPhone: values.contactPhone || undefined,
    contactEmail: values.contactEmail || undefined,
    rewardAmount: values.rewardAmount,
    rewardCurrency: values.rewardCurrency || 'COP',
  };
}

export function PetForm({ mode = 'create', pet, onSuccess, onCancel, className }: PetFormProps) {
  const router = useRouter();
  const initialValues = React.useMemo(() => (pet ? valuesFromPet(pet) : emptyValues()), [pet]);
  const form = useForm<PetFormValues>({
    resolver: zodResolver(createPetSchema) as unknown as Resolver<PetFormValues>,
    defaultValues: initialValues,
  });
  const rootError = form.formState.errors.root?.message;

  React.useEffect(() => {
    form.reset(initialValues);
  }, [initialValues, form]);

  const mainPhotoUrl = form.watch('mainPhotoUrl') ?? '';
  const additionalPhotoUrls = form.watch('additionalPhotoUrls') ?? [];
  const latitude = form.watch('latitude');
  const longitude = form.watch('longitude');

  const onSubmit = async (values: PetFormValues) => {
    try {
      const payload = toApiInput(values);
      const saved =
        mode === 'edit' && pet
          ? await petsApi.update(pet.id, payload)
          : await petsApi.create(payload);
      toast.success(
        mode === 'edit' ? 'Los cambios se guardaron correctamente.' : 'Tu caso fue publicado. ¡Mucho ánimo!',
      );
      if (onSuccess) {
        onSuccess(saved);
      } else if (mode === 'create') {
        router.push(`/mascotas/${saved.slug}`);
      }
      router.refresh();
    } catch (error) {
      const message = getErrorMessage(error);
      form.setError('root', { message });
      toast.error(message);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className={cn('space-y-8', className)} noValidate>
        <section className="surface space-y-5 p-5 md:p-6">
          <div>
            <h2 className="text-lg font-bold">Datos de la mascota</h2>
            <p className="text-sm text-muted-foreground">Cuanta más información, más fácil será reconocerla.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre *</FormLabel>
                  <FormControl><Input placeholder="Ej. Luna" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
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
              name="breed"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Raza</FormLabel>
                  <FormControl><Input placeholder="Ej. Labrador" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="size"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tamaño *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      {PET_SIZES.map((size) => <SelectItem key={size} value={size}>{PET_SIZE_LABELS[size]}</SelectItem>)}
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
                  <FormLabel>Color *</FormLabel>
                  <FormControl><Input placeholder="Ej. Dorado con manchas blancas" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sex"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sexo *</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                    <SelectContent>
                      {PET_SEXES.map((sex) => <SelectItem key={sex} value={sex}>{PET_SEX_LABELS[sex]}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Edad</FormLabel>
                  <FormControl><Input placeholder="Ej. 3 años" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="characteristics"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Características distintivas</FormLabel>
                  <FormControl><Input placeholder="Ej. collar rojo, oreja izquierda caída" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        <section className="surface space-y-5 p-5 md:p-6">
          <div>
            <h2 className="text-lg font-bold">Fotografías</h2>
            <p className="text-sm text-muted-foreground">La foto principal es obligatoria.</p>
          </div>
          <FormField
            control={form.control}
            name="mainPhotoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Foto principal *</FormLabel>
                <FormControl>
                  <ImageUploader
                    mainPhotoUrl={field.value ?? ''}
                    additionalPhotoUrls={additionalPhotoUrls}
                    onMainPhotoChange={(url) => form.setValue('mainPhotoUrl', url, { shouldValidate: true, shouldDirty: true })}
                    onAdditionalPhotosChange={(urls) => form.setValue('additionalPhotoUrls', urls, { shouldDirty: true })}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className="text-xs text-muted-foreground">
            Imágenes cargadas: {mainPhotoUrl ? 1 : 0} principal · {additionalPhotoUrls.length} adicionales
          </p>
        </section>

        <section className="surface space-y-5 p-5 md:p-6">
          <div>
            <h2 className="text-lg font-bold">Desaparición y ubicación</h2>
            <p className="text-sm text-muted-foreground">Define cuándo y dónde la viste por última vez.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="lostAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha y hora *</FormLabel>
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
              name="approximateTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Momento aproximado</FormLabel>
                  <FormControl><Input placeholder="Ej. Media tarde" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="country"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>País *</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="department"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Departamento *</FormLabel>
                  <FormControl><Input placeholder="Ej. Cundinamarca" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Ciudad *</FormLabel>
                  <FormControl><Input placeholder="Ej. Bogotá" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="zone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Zona o barrio</FormLabel>
                  <FormControl><Input placeholder="Ej. Chapinero, carrera 7" {...field} /></FormControl>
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
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="latitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Latitud</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" readOnly value={field.value} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="longitude"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Longitud</FormLabel>
                  <FormControl>
                    <Input type="number" step="any" readOnly value={field.value} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        <section className="surface space-y-5 p-5 md:p-6">
          <div>
            <h2 className="text-lg font-bold">Relato y contacto</h2>
            <p className="text-sm text-muted-foreground">Explica las circunstancias y cómo pueden contactarte.</p>
          </div>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>¿Qué ocurrió? *</FormLabel>
                <FormControl>
                  <Textarea placeholder="Cuéntanos las circunstancias de la desaparición…" rows={5} {...field} />
                </FormControl>
                <FormDescription>Mínimo 10 caracteres.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="contactName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre de contacto</FormLabel>
                  <FormControl><Input {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono de contacto</FormLabel>
                  <FormControl><Input type="tel" placeholder="+57 300 123 4567" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="contactEmail"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correo de contacto</FormLabel>
                  <FormControl><Input type="email" placeholder="tu@correo.com" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rewardAmount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Recompensa</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step={1000}
                      value={field.value ?? ''}
                      onChange={(event) =>
                        field.onChange(event.target.value === '' ? undefined : Number(event.target.value))
                      }
                      onBlur={field.onBlur}
                      name={field.name}
                      ref={field.ref}
                      placeholder="Opcional"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rewardCurrency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Moneda</FormLabel>
                  <FormControl><Input maxLength={3} {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </section>

        {rootError && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-sm text-destructive">
            {rootError}
          </p>
        )}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => (onCancel ? onCancel() : router.back())}>
            Cancelar
          </Button>
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting
              ? mode === 'edit' ? 'Guardando…' : 'Publicando…'
              : mode === 'edit' ? 'Guardar cambios' : 'Publicar caso'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
