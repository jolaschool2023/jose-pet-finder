import { clsx, type ClassValue } from 'clsx';
import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/** Extrae un mensaje legible para mostrar al usuario a partir de cualquier error. */
export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === 'string' && error) return error;
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const value = (error as { message?: unknown }).message;
    if (typeof value === 'string' && value) return value;
    if (Array.isArray(value)) return value.filter((item) => typeof item === 'string').join(', ');
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.';
}

/** Convierte el valor de un input `datetime-local` a ISO con zona horaria. */
export function toIsoDateTime(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

/** Convierte una fecha ISO al formato que espera un input `datetime-local`. */
export function toDateTimeLocal(value: string | null | undefined): string {
  if (!value) return '';
  const date = isValid(parseISO(value)) ? parseISO(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (number: number) => String(number).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDate(value: string | null | undefined, pattern = 'd MMM yyyy'): string {
  if (!value) return '—';
  const date = isValid(parseISO(value)) ? parseISO(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return format(date, pattern, { locale: es });
}

export function formatRelativeDate(value: string | null | undefined): string {
  if (!value) return '—';
  const date = isValid(parseISO(value)) ? parseISO(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `hace ${formatDistanceToNowStrict(date, { locale: es, addSuffix: false })}`;
}

export function formatCurrency(amount: number | null | undefined, currency = 'COP'): string {
  if (amount === null || amount === undefined) return '—';
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${new Intl.NumberFormat('es-CO').format(amount)}`;
  }
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}
