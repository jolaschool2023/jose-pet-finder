'use client';

import * as React from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { PetDto } from '@petfinder/shared';
import { DEFAULT_MAP_CENTER } from '@petfinder/shared';
import { cn } from '@/lib/utils';

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

interface PetMapProps {
  pets: PetDto[];
  onSelectPet?: (id: string) => void;
  selectedPetId?: string | null;
  className?: string;
  center?: [number, number];
  zoom?: number;
}

function markerIcon(selected: boolean) {
  return L.divIcon({
    className: 'petfinder-marker',
    html: `<span class="petfinder-marker-dot${selected ? ' is-selected' : ''}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    popupAnchor: [0, -10],
  });
}

function MapViewport({
  pets,
  center,
  zoom,
}: {
  pets: PetDto[];
  center?: [number, number];
  zoom?: number;
}) {
  const map = useMap();

  React.useEffect(() => {
    if (pets.length === 0) {
      map.setView(center ?? [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude], zoom ?? 12);
      return;
    }
    if (pets.length === 1) {
      map.setView([pets[0].latitude, pets[0].longitude], zoom ?? 13);
      return;
    }
    const bounds = L.latLngBounds(pets.map((pet) => [pet.latitude, pet.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
  }, [pets, center, zoom, map]);

  return null;
}

export function PetMap({ pets, onSelectPet, selectedPetId, className, center, zoom }: PetMapProps) {
  return (
    <div className={cn('h-full min-h-[320px] w-full overflow-hidden rounded-xl', className)}>
      <MapContainer
        center={center ?? [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude]}
        zoom={zoom ?? 12}
        scrollWheelZoom
      >
        <TileLayer url={TILE_URL} attribution="&copy; OpenStreetMap" />
        <MapViewport pets={pets} center={center} zoom={zoom} />
        {pets.map((pet) => (
          <Marker
            key={pet.id}
            position={[pet.latitude, pet.longitude]}
            icon={markerIcon(pet.id === selectedPetId)}
            eventHandlers={{ click: () => onSelectPet?.(pet.id) }}
          >
            <Popup>
              <div className="w-44 space-y-1">
                {pet.mainPhotoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={pet.mainPhotoUrl}
                    alt={`Foto de ${pet.name}`}
                    className="h-24 w-full rounded-md object-cover"
                  />
                )}
                <button
                  type="button"
                  onClick={() => onSelectPet?.(pet.id)}
                  className="block text-sm font-bold text-primary hover:underline"
                >
                  {pet.name}
                </button>
                <p className="text-xs text-muted-foreground">
                  {pet.city}{pet.zone ? ` · ${pet.zone}` : ''}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
