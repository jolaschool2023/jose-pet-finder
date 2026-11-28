import { Suspense } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { Skeleton } from '@/components/ui/skeleton';

export default function LoginPage() {
  return (
    <AuthShell
      title="Ingresa a tu cuenta"
      description="Gestiona tus casos y recibe alertas de avistamientos."
      footer={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link href="/registro" className="font-semibold text-primary hover:underline">Regístrate</Link>
        </>
      }
    >
      <Suspense fallback={<div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
