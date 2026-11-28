'use client';

import * as React from 'react';
import { LocateFixed, RotateCcw, Search } from 'lucide-react';
import {
  PET_SIZES,
  PET_SIZE_LABELS,
  PET_STATUSES,
  PET_STATUS_LABELS,
  PET_TYPES,
  PET_TYPE_LABELS,
  type PetSize,
  type PetStatus,
  type PetType,
} from '@petfinder/shared';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';

export type PetFilterValues = {
  q: string;
  type: PetType | '';
  size: PetSize | '';
  status: PetStatus | '';
  city: string;
  department: string;
  radiusKm: number;
  latitude?: number;
  longitude?: number;
};

interface PetFiltersProps {
  value: PetFilterValues;
  onChange: (value: PetFilterValues) => void;
  onSubmit: () => void;
  onReset: () => void;
  isFetching?: boolean;
}

const radiusOptions = [5, 10, 25, 50, 100, 200];

export function PetFilters({ value, onChange, onSubmit, onReset, isFetching }: PetFiltersProps) {
  const [search, setSearch] = React.useState(value.q);

  React.useEffect(() => {
    setSearch(value.q);
  }, [value.q]);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onChange({ ...value, q: search });
    onSubmit();
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Tu navegador no admite geolocalización.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        onChange({
          ...value,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        toast.success('Ubicación aplicada a la búsqueda.');
      },
      () => toast.error(getErrorMessage('No pudimos obtener tu ubicación.')),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <form onSubmit={submit} className="surface space-y-4 p-4" aria-label="Filtros de búsqueda">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2 sm:col-span-2 lg:col-span-2">
          <Label htmlFor="filter-q">Buscar por nombre o descripción</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="filter-q"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Ej. Luna, labrador, gato gris…"
              className="pl-9"
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-type">Tipo</Label>
          <Select
            value={value.type || undefined}
            onValueChange={(next) => onChange({ ...value, type: next as PetType })}
          >
            <SelectTrigger id="filter-type"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              {PET_TYPES.map((type) => (
                <SelectItem key={type} value={type}>{PET_TYPE_LABELS[type]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-size">Tamaño</Label>
          <Select
            value={value.size || undefined}
            onValueChange={(next) => onChange({ ...value, size: next as PetSize })}
          >
            <SelectTrigger id="filter-size"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              {PET_SIZES.map((size) => (
                <SelectItem key={size} value={size}>{PET_SIZE_LABELS[size]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-status">Estado</Label>
          <Select
            value={value.status || undefined}
            onValueChange={(next) => onChange({ ...value, status: next as PetStatus })}
          >
            <SelectTrigger id="filter-status"><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              {PET_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>{PET_STATUS_LABELS[status]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-radius">Radio (km)</Label>
          <Select
            value={String(value.radiusKm)}
            onValueChange={(next) => onChange({ ...value, radiusKm: Number(next) })}
          >
            <SelectTrigger id="filter-radius"><SelectValue /></SelectTrigger>
            <SelectContent>
              {radiusOptions.map((radius) => (
                <SelectItem key={radius} value={String(radius)}>{radius} km</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="filter-city">Ciudad</Label>
          <Input
            id="filter-city"
            value={value.city}
            onChange={(event) => onChange({ ...value, city: event.target.value })}
            placeholder="Ej. Bogotá"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="filter-department">Departamento</Label>
          <Input
            id="filter-department"
            value={value.department}
            onChange={(event) => onChange({ ...value, department: event.target.value })}
            placeholder="Ej. Cundinamarca"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isFetching}>
          <Search /> {isFetching ? 'Buscando…' : 'Buscar'}
        </Button>
        <Button type="button" variant="outline" onClick={onReset}>
          <RotateCcw /> Limpiar filtros
        </Button>
        <Button type="button" variant="ghost" onClick={useMyLocation}>
          <LocateFixed /> Usar mi ubicación
        </Button>
        {value.latitude !== undefined && value.longitude !== undefined && (
          <span className="text-xs text-success">Ubicación activa como centro del radio</span>
        )}
      </div>
    </form>
  );
}
