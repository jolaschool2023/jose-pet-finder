'use client';

import * as React from 'react';
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { UPLOAD_LIMITS } from '@petfinder/shared';
import { Button } from '@/components/ui/button';
import { PetImage } from '@/components/pets/pet-image';
import { uploadsApi } from '@/lib/api';
import { cn, getErrorMessage } from '@/lib/utils';

interface ImageUploaderProps {
  mainPhotoUrl: string;
  additionalPhotoUrls: string[];
  onMainPhotoChange: (url: string) => void;
  onAdditionalPhotosChange: (urls: string[]) => void;
  maxPhotos?: number;
  disabled?: boolean;
}

export function ImageUploader({
  mainPhotoUrl,
  additionalPhotoUrls,
  onMainPhotoChange,
  onAdditionalPhotosChange,
  maxPhotos = UPLOAD_LIMITS.maxImagesPerPet,
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const total = (mainPhotoUrl ? 1 : 0) + additionalPhotoUrls.length;

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;

    const allowed = UPLOAD_LIMITS.allowedMimeTypes as readonly string[];
    const valid = files.filter((file) => allowed.includes(file.type));
    const oversized = files.filter((file) => file.size > UPLOAD_LIMITS.maxFileSizeBytes);
    const problems: string[] = [];
    if (valid.length !== files.length) problems.push('Solo se permiten imágenes JPG, PNG o WEBP.');
    if (oversized.length > 0) problems.push('Cada imagen debe pesar menos de 5 MB.');

    const slots = maxPhotos - total;
    if (slots <= 0) {
      problems.push(`Puedes subir como máximo ${maxPhotos} imágenes.`);
    }

    if (problems.length > 0) {
      setError(problems.join(' '));
      return;
    }

    setError(null);
    setUploading(true);
    let main = mainPhotoUrl;
    let extras = [...additionalPhotoUrls];
    let uploaded = 0;
    const failures: string[] = [];

    for (const file of valid.slice(0, slots)) {
      try {
        const result = await uploadsApi.uploadImage(file);
        uploaded += 1;
        if (!main) {
          main = result.url;
          onMainPhotoChange(result.url);
        } else {
          extras = [...extras, result.url];
          onAdditionalPhotosChange(extras);
        }
      } catch (uploadError) {
        failures.push(getErrorMessage(uploadError));
      }
    }

    setUploading(false);
    if (uploaded > 0) toast.success(`${uploaded} ${uploaded === 1 ? 'imagen subida' : 'imágenes subidas'}.`);
    if (failures.length > 0) setError(failures.join(' '));
  };

  const removeMain = () => {
    const [nextMain, ...rest] = additionalPhotoUrls;
    onMainPhotoChange(nextMain ?? '');
    onAdditionalPhotosChange(rest);
  };

  const makeMain = (url: string) => {
    const rest = additionalPhotoUrls.filter((item) => item !== url);
    onAdditionalPhotosChange([mainPhotoUrl, ...rest].filter(Boolean));
    onMainPhotoChange(url);
  };

  const removeAdditional = (url: string) => {
    onAdditionalPhotosChange(additionalPhotoUrls.filter((item) => item !== url));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Fotografías</p>
        <span className="text-xs text-muted-foreground">{total} de {maxPhotos} imágenes</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {mainPhotoUrl && (
          <div className="relative aspect-square overflow-hidden rounded-xl border">
            <PetImage src={mainPhotoUrl} alt="Foto principal" sizes="(max-width: 640px) 50vw, 200px" className="h-full w-full" />
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
              <Star className="size-3" /> Principal
            </span>
            <button
              type="button"
              onClick={removeMain}
              disabled={disabled}
              aria-label="Quitar foto principal"
              className="absolute right-2 top-2 rounded-full bg-background/90 p-1.5 text-destructive shadow-sm hover:bg-background"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        )}
        {additionalPhotoUrls.map((url) => (
          <div key={url} className="relative aspect-square overflow-hidden rounded-xl border">
            <PetImage src={url} alt="Foto adicional" sizes="(max-width: 640px) 50vw, 200px" className="h-full w-full" />
            <div className="absolute bottom-2 left-2 right-2 flex gap-1">
              <button
                type="button"
                onClick={() => makeMain(url)}
                disabled={disabled}
                className="inline-flex items-center gap-1 rounded-md bg-background/90 px-2 py-1 text-[11px] font-semibold hover:bg-background"
              >
                <Star className="size-3" /> Portada
              </button>
              <button
                type="button"
                onClick={() => removeAdditional(url)}
                disabled={disabled}
                aria-label="Quitar foto adicional"
                className="rounded-md bg-background/90 p-1 text-destructive hover:bg-background"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {total < maxPhotos && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
            className={cn(
              'flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-60',
            )}
          >
            {uploading ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className="size-6" />}
            <span className="px-2 text-center text-xs">{uploading ? 'Subiendo…' : 'Agregar fotos'}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_LIMITS.allowedMimeTypes.join(',')}
        multiple
        className="sr-only"
        onChange={(event) => void handleFiles(event)}
        aria-label="Seleccionar fotografías"
      />
      <p className="text-xs text-muted-foreground">
        JPG, PNG o WEBP · máximo 5 MB por imagen · la primera foto será la principal.
      </p>
      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
