'use client';

import Link from 'next/link';
import { CalendarDays, MapPin, PawPrint } from 'lucide-react';
import type { PetDto } from '@petfinder/shared';
import { PET_TYPE_LABELS } from '@petfinder/shared';
import { PetImage } from '@/components/pets/pet-image';
import { PetStatusBadge } from '@/components/pets/status-badge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn, formatCurrency, formatDate } from '@/lib/utils';

interface PetCardProps {
  pet: PetDto;
  highlighted?: boolean;
  onSelect?: (id: string) => void;
}

export function PetCard({ pet, highlighted = false, onSelect }: PetCardProps) {
  return (
    <Card
      id={`pet-card-${pet.id}`}
      className={cn(
        'group overflow-hidden border transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft',
        highlighted && 'border-primary ring-2 ring-primary/40',
      )}
    >
      <Link
        href={`/mascotas/${pet.slug}`}
        onClick={() => onSelect?.(pet.id)}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Ver detalles de ${pet.name}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {pet.mainPhotoUrl ? (
            <PetImage
              src={pet.mainPhotoUrl}
              alt={`Foto de ${pet.name}`}
              className="transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground">
              <PawPrint className="size-10" />
            </div>
          )}
          <div className="absolute left-3 top-3">
            <PetStatusBadge status={pet.status} />
          </div>
        </div>
      </Link>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link href={`/mascotas/${pet.slug}`} className="text-base font-bold hover:text-primary">
              {pet.name}
            </Link>
            <p className="text-xs text-muted-foreground">
              {PET_TYPE_LABELS[pet.type]}
              {pet.breed ? ` · ${pet.breed}` : ''}
            </p>
          </div>
          {pet.rewardAmount ? (
            <Badge variant="outline" className="shrink-0">
              {formatCurrency(pet.rewardAmount, pet.rewardCurrency ?? 'COP')}
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" /> {pet.city}
            {pet.department ? `, ${pet.department}` : ''}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" /> {formatDate(pet.lostAt)}
          </span>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{pet.description}</p>
        {typeof pet.sightingCount === 'number' && (
          <p className="text-xs font-medium text-primary">
            {pet.sightingCount} {pet.sightingCount === 1 ? 'avistamiento' : 'avistamientos'}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
