import {
  PET_STATUS_LABELS,
  SIGHTING_STATUS_LABELS,
  type PetStatus,
  type SightingStatus,
} from '@petfinder/shared';
import { Badge, type BadgeProps } from '@/components/ui/badge';

export function PetStatusBadge({ status }: { status: PetStatus }) {
  const variant: BadgeProps['variant'] =
    status === 'ENCONTRADA' ? 'success' : status === 'DESAPARECIDA' ? 'warning' : 'muted';
  return <Badge variant={variant}>{PET_STATUS_LABELS[status]}</Badge>;
}

export function SightingStatusBadge({ status }: { status: SightingStatus }) {
  const variant: BadgeProps['variant'] =
    status === 'CONFIRMADO' ? 'success' : status === 'PENDIENTE' ? 'warning' : 'muted';
  return <Badge variant={variant}>{SIGHTING_STATUS_LABELS[status]}</Badge>;
}
