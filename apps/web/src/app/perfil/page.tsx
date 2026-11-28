'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { Camera, LogOut, PawPrint, Upload } from 'lucide-react';
import { toast } from 'sonner';
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from '@petfinder/shared';
import { useAuth } from '@/components/auth/auth-provider';
import { RequireAuth } from '@/components/auth/require-auth';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, getErrorMessage, initials } from '@/lib/utils';
import { uploadsApi, usersApi } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

type ProfileFormValues = z.input<typeof updateProfileSchema>;

const STATS_PARAMS = { page: 1, limit: 1 };

function PerfilContent() {
  const { user, setUser, logout } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: queryKeys.users.me,
    queryFn: usersApi.getMe,
    initialData: user ?? undefined,
  });
  const profile = profileQuery.data;

  const postsQuery = useQuery({
    queryKey: queryKeys.users.posts(STATS_PARAMS),
    queryFn: () => usersApi.getMyPosts(STATS_PARAMS),
  });
  const sightingsQuery = useQuery({
    queryKey: queryKeys.users.sightings(STATS_PARAMS),
    queryFn: () => usersApi.getMySightings(STATS_PARAMS),
  });

  const defaults = React.useMemo<ProfileFormValues>(
    () => ({
      name: profile?.name ?? '',
      phone: profile?.phone ?? '',
      avatarUrl: profile?.avatarUrl ?? '',
    }),
    [profile],
  );

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: defaults,
  });

  React.useEffect(() => {
    form.reset(defaults);
  }, [defaults, form]);

  const avatarUrl = form.watch('avatarUrl') ?? '';

  const onSubmit = async (values: ProfileFormValues) => {
    setError(null);
    try {
      const updated = await usersApi.updateMe(values as UpdateProfileInput);
      setUser(updated);
      queryClient.setQueryData(queryKeys.users.me, updated);
      toast.success('Tu perfil fue actualizado.');
    } catch (submitError) {
      const message = getErrorMessage(submitError);
      setError(message);
      toast.error(message);
    }
  };

  const uploadAvatar = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const result = await uploadsApi.uploadImage(file);
      form.setValue('avatarUrl', result.url, { shouldDirty: true });
      toast.success('Imagen de perfil actualizada. Guarda los cambios para aplicarla.');
    } catch (uploadError) {
      toast.error(getErrorMessage(uploadError));
    } finally {
      setUploading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success('Cerraste sesión correctamente.');
    router.push('/');
    router.refresh();
  };

  if (profileQuery.isPending || !profile) {
    return (
      <div className="container max-w-4xl space-y-6 py-8">
        <Skeleton className="h-10 w-52" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="container max-w-4xl space-y-6 py-8 md:py-10">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">Tu cuenta</p>
        <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">Mi perfil</h1>
        <p className="mt-2 text-muted-foreground">Administra tus datos personales y revisa tu actividad.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <p className="text-2xl font-extrabold text-primary">{postsQuery.data?.meta.total ?? 0}</p>
            <p className="text-xs text-muted-foreground">Casos publicados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-2xl font-extrabold text-primary">{sightingsQuery.data?.meta.total ?? 0}</p>
            <p className="text-xs text-muted-foreground">Avistamientos reportados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-sm font-bold text-primary">{formatDate(profile.createdAt)}</p>
            <p className="text-xs text-muted-foreground">Miembro desde</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
              <div className="flex flex-wrap items-center gap-4">
                <Avatar className="size-20">
                  {avatarUrl && <AvatarImage src={avatarUrl} alt={profile.name} />}
                  <AvatarFallback className="text-xl">{initials(profile.name)}</AvatarFallback>
                </Avatar>
                <div className="space-y-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-accent">
                    {uploading ? <Upload className="size-4 animate-pulse" /> : <Camera className="size-4" />}
                    {uploading ? 'Subiendo…' : 'Cambiar foto'}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void uploadAvatar(event)} />
                  </label>
                  <p className="text-xs text-muted-foreground">JPG, PNG o WEBP · máximo 5 MB.</p>
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre</FormLabel>
                      <FormControl><Input autoComplete="name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Teléfono</FormLabel>
                      <FormControl><Input type="tel" autoComplete="tel" placeholder="+57 300 123 4567" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="rounded-lg bg-muted/60 p-4 text-sm">
                <p className="font-medium">{profile.email}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {profile.emailVerifiedAt ? 'Correo verificado' : 'Correo pendiente de verificación'}
                </p>
              </div>

              {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                <Button type="button" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => void handleLogout()}>
                  <LogOut /> Cerrar sesión
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? 'Guardando…' : 'Guardar cambios'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Actividad reciente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-foreground">
          <p className="flex items-center gap-2"><PawPrint className="size-4 text-primary" /> {postsQuery.data?.meta.total ?? 0} casos publicados.</p>
          <p className="flex items-center gap-2"><PawPrint className="size-4 text-primary" /> {sightingsQuery.data?.meta.total ?? 0} avistamientos compartidos.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PerfilPage() {
  return (
    <RequireAuth>
      <PerfilContent />
    </RequireAuth>
  );
}
