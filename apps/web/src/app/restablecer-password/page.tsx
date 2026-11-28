'use client';

import * as React from 'react';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { resetPasswordSchema } from '@petfinder/shared';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { authApi } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';

type ResetPasswordValues = z.input<typeof resetPasswordSchema>;

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [done, setDone] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [confirmation, setConfirmation] = React.useState('');

  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: '' },
  });

  React.useEffect(() => {
    form.reset({ token, password: '' });
  }, [token, form]);

  const onSubmit = async (values: ResetPasswordValues) => {
    setError(null);
    if (values.password !== confirmation) {
      form.setError('password', { message: 'Las contraseñas no coinciden.' });
      return;
    }
    try {
      await authApi.resetPassword(values.token, values.password);
      setDone(true);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  };

  if (!token) {
    return (
      <div className="rounded-xl bg-destructive/10 p-4 text-center text-sm text-destructive" role="alert">
        Este enlace no incluye un token válido. Solicita una nueva recuperación de contraseña.
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" />
        <p className="font-semibold">Contraseña actualizada</p>
        <p className="text-sm text-muted-foreground">Ya puedes ingresar con tu nueva contraseña.</p>
        <Button asChild className="mt-2"><Link href="/login">Ir al inicio de sesión</Link></Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nueva contraseña</FormLabel>
              <FormControl><Input type="password" autoComplete="new-password" placeholder="Mínimo 8 caracteres" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="space-y-2">
          <Label htmlFor="confirm-password">Confirma tu contraseña</Label>
          <Input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
          />
        </div>
        {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Guardando…' : 'Restablecer contraseña'}
        </Button>
      </form>
    </Form>
  );
}

export default function RestablecerPasswordPage() {
  return (
    <AuthShell
      title="Restablece tu contraseña"
      description="Elige una contraseña nueva y segura para tu cuenta."
      footer={<Link href="/login" className="font-semibold text-primary hover:underline">Volver al inicio de sesión</Link>}
    >
      <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>
        <ResetPasswordContent />
      </Suspense>
    </AuthShell>
  );
}
