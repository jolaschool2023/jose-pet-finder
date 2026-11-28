'use client';

import * as React from 'react';
import Link from 'next/link';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, Loader2, MailCheck, XCircle } from 'lucide-react';
import { AuthShell } from '@/components/auth/auth-shell';
import { Button } from '@/components/ui/button';
import { authApi } from '@/lib/api';
import { getErrorMessage } from '@/lib/utils';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const [state, setState] = React.useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = React.useState('');

  React.useEffect(() => {
    if (!token) {
      setState('idle');
      return;
    }
    let active = true;
    setState('loading');
    authApi
      .verifyEmail(token)
      .then(() => {
        if (active) setState('success');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setMessage(getErrorMessage(error));
        setState('error');
      });
    return () => {
      active = false;
    };
  }, [token]);

  if (state === 'loading') {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
        <Loader2 className="size-9 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Verificando tu correo…</p>
      </div>
    );
  }

  if (state === 'success') {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
        <CheckCircle2 className="size-10 text-success" />
        <p className="font-semibold">¡Correo verificado!</p>
        <p className="text-sm text-muted-foreground">Tu cuenta está lista para usar.</p>
        <Button asChild className="mt-2"><Link href="/mis-casos">Ir a mis casos</Link></Button>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center" role="alert">
        <XCircle className="size-10 text-destructive" />
        <p className="font-semibold">No pudimos verificar el correo</p>
        <p className="text-sm text-muted-foreground">{message}</p>
        <Button asChild variant="outline" className="mt-2"><Link href="/login">Volver al inicio de sesión</Link></Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center">
      <MailCheck className="size-10 text-primary" />
      <p className="font-semibold">Revisa tu bandeja de entrada</p>
      <p className="text-sm text-muted-foreground">
        Te enviamos un enlace de verificación. Ábrelo en este navegador o usa el enlace que enviamos a tu correo.
      </p>
      <Button asChild variant="outline" className="mt-2"><Link href="/mascotas">Explorar mascotas</Link></Button>
    </div>
  );
}

export default function VerificarCorreoPage() {
  return (
    <AuthShell
      title="Verificación de correo"
      description="Confirma tu dirección para activar todas las funciones de tu cuenta."
    >
      <Suspense fallback={<p className="text-sm text-muted-foreground">Cargando…</p>}>
        <VerifyEmailContent />
      </Suspense>
    </AuthShell>
  );
}
