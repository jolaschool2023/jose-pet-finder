import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Detalle de la mascota',
  description: 'Conoce los detalles del caso, su ubicación y los avistamientos reportados.',
};

export default function PetDetailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
