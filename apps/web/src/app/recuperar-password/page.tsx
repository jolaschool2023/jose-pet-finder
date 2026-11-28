'use client';

import * as React from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import type { z } from 'zod';
import { CheckCircle2 } from 'lucide-react';
import { forgotPasswordSchema } from '@petfinder/shared';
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
import { authApi } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';

type ForgotPasswordValues = z.input<typeof forgotPasswordSchema>;

export default function RecuperarPasswordPage() {
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordValues) => {
    setError(null);
    try {
      await authApi.forgotPassword(values.email);
      setSent(true);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  };

  return (
    <AuthShell
      title="Recupera tu contraseña"
      description="Te enviaremos un correo con las instrucciones para crear una nueva."
      footer={<Link href="/login" className="font-semibold text-primary hover:underline">Volver al inicio de sesión</Link>}
    >
      {sent ? (
        <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
          <CheckCircle2 className="size-10 text-success" />
          <p className="font-semibold">Revisa tu correo</p>
          <p className="text-sm text-muted-foreground">Si la cuenta existe, encontrarás ahí el enlace de recuperación.</p>
        </div>
      ) : (
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Correo electrónico</FormLabel>
                  <FormControl><Input type="email" autoComplete="email" placeholder="tu@correo.com" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
            <Button type="submit" size="lg" className="w-full" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Enviando…' : 'Enviar instrucciones'}
            </Button>
          </form>
        </Form>
      )}
    </AuthShell>
  );
}
