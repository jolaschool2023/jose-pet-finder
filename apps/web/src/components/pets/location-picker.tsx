'use client';

import * as React from 'react';
import L from 'leaflet';
import { LocateFixed, MapPin } from 'lucide-react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { toast } from 'sonner';
import { DEFAULT_MAP_CENTER } from '@petfinder/shared';
import { Button } from '@/components/ui/button';
import { cn, getErrorMessage } from '@/lib/utils';

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ?? 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

interface LocationPickerProps {
  latitude?: number;
  longitude?: number;
  onChange: (latitude: number, longitude: number) => void;
  className?: string;
}

const markerIcon = L.divIcon({
  className: 'petfinder-marker',
  html: '<span class="petfinder-marker-dot is-selected"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function ClickToPick({ onPick }: { onPick: (latitude: number, longitude: number) => void }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function Recenter({ latitude, longitude }: { latitude?: number; longitude?: number }) {
  const map = useMap();
  React.useEffect(() => {
    if (typeof latitude === 'number' && typeof longitude === 'number') {
      map.setView([latitude, longitude], Math.max(map.getZoom(), 13));
    }
  }, [latitude, longitude, map]);
  return null;
}

export function LocationPicker({ latitude, longitude, onChange, className }: LocationPickerProps) {
  const hasLocation =
    typeof latitude === 'number' && typeof longitude === 'number' &&
    Number.isFinite(latitude) && Number.isFinite(longitude);

  const position: [number, number] = hasLocation
    ? [latitude as number, longitude as number]
    : [DEFAULT_MAP_CENTER.latitude, DEFAULT_MAP_CENTER.longitude];

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Tu navegador no admite geolocalización.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (result) => {
        onChange(result.coords.latitude, result.coords.longitude);
        toast.success('Ubicación obtenida correctamente.');
      },
      () => toast.error(getErrorMessage('No pudimos obtener tu ubicación.')),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <MapPin className="size-4 text-primary" /> Ubicación en el mapa
        </p>
        <Button type="button" variant="outline" size="sm" onClick={useMyLocation}>
          <LocateFixed /> Usar mi ubicación
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Haz clic en el mapa o arrastra el marcador para ajustar el punto exacto.
      </p>
      <div className="h-72 overflow-hidden rounded-xl border">
        <MapContainer center={position} zoom={13} scrollWheelZoom>
          <TileLayer url={TILE_URL} attribution="&copy; OpenStreetMap" />
          <ClickToPick onPick={onChange} />
          <Recenter latitude={latitude} longitude={longitude} />
          <Marker
            position={position}
            icon={markerIcon}
            draggable
            eventHandlers={{
              dragend: (event) => {
                const marker = event.target as L.Marker;
                const point = marker.getLatLng();
                onChange(point.lat, point.lng);
              },
            }}
          />
        </MapContainer>
      </div>
      <p className="text-xs tabular-nums text-muted-foreground">
        {hasLocation
          ? `Coordenadas: ${(latitude as number).toFixed(5)}, ${(longitude as number).toFixed(5)}`
          : 'Selecciona un punto en el mapa.'}
      </p>
    </div>
  );
}
