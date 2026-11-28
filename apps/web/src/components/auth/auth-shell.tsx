import Link from 'next/link';
import { PawPrint } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthShell({ title, description, children, footer }: AuthShellProps) {
  return (
    <div className="container flex min-h-[78vh] items-center justify-center py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link
            href="/"
            className="inline-flex size-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm"
            aria-label="Ir al inicio"
          >
            <PawPrint className="size-6" />
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        </div>
        <Card>
          <CardHeader className="sr-only"><p>{title}</p></CardHeader>
          <CardContent className="pt-5">{children}</CardContent>
        </Card>
        {footer && <div className="text-center text-sm text-muted-foreground">{footer}</div>}
      </div>
    </div>
  );
}
