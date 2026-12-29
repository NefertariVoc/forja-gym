import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getExerciseImageFallbackUrl, getExerciseImageUrl } from '../utils/metrics';

interface ExerciseImageProps {
  /** Either a relative free-exercise-db path (e.g. "Pullups/1.jpg") or a data:/http URL */
  imageSource: string | null;
  alt: string;
  className?: string;
  fallbackText?: string;
  largeFallback?: boolean;
}

export const ExerciseImage: React.FC<ExerciseImageProps> = ({
  imageSource,
  alt,
  className = 'h-full w-full object-cover',
  fallbackText,
  largeFallback = false,
}) => {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'failed'>('primary');

  useEffect(() => {
    setStage('primary');
  }, [imageSource]);

  if (!imageSource || stage === 'failed') {
    if (largeFallback) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-[#9CA3AF]">
          <ImageOff className="h-8 w-8 text-[#6B7280]" />
          <p className="text-sm font-medium">Imagen no disponible offline</p>
          <p className="text-xs text-[#6B7280]">
            Descarga las fotos en Ajustes antes de ir al gimnasio sin cobertura.
          </p>
        </div>
      );
    }
    return (
      <div className="flex h-full w-full items-center justify-center text-xs font-bold text-[#F5A623]">
        {fallbackText ?? alt.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  const isDirectUrl =
    imageSource.startsWith('data:') ||
    imageSource.startsWith('http://') ||
    imageSource.startsWith('https://');

  const src = isDirectUrl
    ? imageSource
    : stage === 'primary'
    ? getExerciseImageUrl(imageSource)
    : getExerciseImageFallbackUrl(imageSource);

  const handleError = () => {
    if (!isDirectUrl && stage === 'primary') {
      setStage('fallback');
    } else {
      setStage('failed');
    }
  };

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={handleError}
      className={className}
    />
  );
};
