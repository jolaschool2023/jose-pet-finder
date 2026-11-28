'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LayoutDashboard, LogOut, Menu, PawPrint, PlusCircle, UserRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/components/auth/auth-provider';
import { NotificationsMenu } from '@/components/layout/notifications-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn, getErrorMessage, initials } from '@/lib/utils';

const publicLinks = [
  { href: '/mascotas', label: 'Buscar mascotas' },
  { href: '/avistamientos', label: 'Avistamientos' },
  { href: '/avistamientos/nuevo', label: 'Reportar avistamiento' },
];

function isActive(pathname: string, href: string) {
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}

export function SiteHeader() {
  const { isAuthenticated, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success('Cerraste sesión correctamente.');
    router.push('/');
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 rounded-md" onClick={() => setMobileOpen(false)}>
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-emerald-600 text-primary-foreground shadow-sm">
            <PawPrint className="size-5" />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Pet<span className="text-primary">Finder</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
                isActive(pathname, link.href) && 'bg-accent text-accent-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Button asChild variant="default" size="sm">
            <Link href="/reportar">
              <PlusCircle /> Reportar mascota
            </Link>
          </Button>
          {isAuthenticated && user ? (
            <>
              <NotificationsMenu />
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    className="flex items-center gap-2 rounded-full p-1 pr-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Menú de usuario"
                  >
                    <Avatar className="size-8">
                      {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.name} />}
                      <AvatarFallback>{initials(user.name)}</AvatarFallback>
                    </Avatar>
                    <span className="max-w-24 truncate text-sm font-medium">{user.name.split(' ')[0]}</span>
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={10}
                    className="z-50 w-52 rounded-xl border bg-popover p-2 shadow-soft"
                  >
                    <DropdownMenu.Item asChild>
                      <Link href="/perfil" className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm outline-none focus:bg-accent">
                        <UserRound className="size-4" /> Mi perfil
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link href="/mis-casos" className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm outline-none focus:bg-accent">
                        <LayoutDashboard className="size-4" /> Mis casos
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Separator className="my-1 h-px bg-border" />
                    <DropdownMenu.Item
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm text-destructive outline-none focus:bg-destructive/10"
                      onSelect={() => void handleLogout()}
                    >
                      <LogOut className="size-4" /> Cerrar sesión
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Ingresar</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/registro">Registrarse</Link>
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex size-10 items-center justify-center rounded-lg text-foreground hover:bg-accent md:hidden"
          onClick={() => setMobileOpen((value) => !value)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <nav className="border-t bg-background px-4 py-3 md:hidden" aria-label="Navegación móvil">
          <div className="flex flex-col gap-1">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                  isActive(pathname, link.href) && 'bg-accent text-accent-foreground',
                )}
              >
                {link.label}
              </Link>
            ))}
            <Link href="/reportar" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-primary">
              Reportar mascota
            </Link>
            {isAuthenticated ? (
              <>
                <Link href="/mis-casos" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium">
                  Mis casos
                </Link>
                <Link href="/perfil" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium">
                  Mi perfil
                </Link>
                <button type="button" onClick={() => { setMobileOpen(false); void handleLogout(); }} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive">
                  Cerrar sesión
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium">
                  Ingresar
                </Link>
                <Link href="/registro" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium">
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
