import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export default function RegistroPage() {
  return (
    <AuthShell
      title="Crea tu cuenta"
      description="Publica casos, reporta avistamientos y ayuda a la comunidad."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link href="/login" className="font-semibold text-primary hover:underline">Ingresa</Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
