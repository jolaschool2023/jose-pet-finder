'use client';

import Image from 'next/image';
import { API_BASE_URL } from '@/lib/api-client';
import { cn } from '@/lib/utils';

interface PetImageProps {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  fill?: boolean;
  width?: number;
  height?: number;
  priority?: boolean;
}

/** Unifica el render de fotos locales (/uploads) y remotas con next/image. */
export function PetImage({
  src,
  alt,
  className,
  sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw',
  fill = true,
  width = 400,
  height = 300,
  priority = false,
}: PetImageProps) {
  const isLocalUpload = src.startsWith('/uploads/');
  // Las imágenes subidas las sirve el API, no el servidor de Next.js.
  const imageSrc = isLocalUpload ? `${API_BASE_URL.replace(/\/api\/v1\/?$/, '')}${src}` : src;
  if (fill) {
    return (
      <Image
        src={imageSrc}
        alt={alt}
        fill
        sizes={sizes}
        className={cn('object-cover', className)}
        unoptimized={isLocalUpload}
        priority={priority}
      />
    );
  }
  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width}
      height={height}
      className={cn('object-cover', className)}
      unoptimized={isLocalUpload}
      priority={priority}
    />
  );
}
