import rawExercises from '../data/exercises.json';
import type { CatalogExercise, CustomExercise } from '../types/workout';

const BASE_CATALOG = rawExercises as CatalogExercise[];

/**
 * Returns the image source (relative free-exercise-db path or custom data URL)
 * that best demonstrates the exercise posture & movement (prefers frame 1).
 */
export function getBestExerciseImageSource(ex: CatalogExercise): string | null {
  if (ex.isCustom && ex.customImageDataUrls && ex.customImageDataUrls.length > 0) {
    return ex.customImageDataUrls[1] ?? ex.customImageDataUrls[0];
  }
  if (ex.images && ex.images.length > 0) {
    return ex.images[1] ?? ex.images[0];
  }
  return null;
}

export function getExerciseImageSources(ex: CatalogExercise): string[] {
  if (ex.isCustom && ex.customImageDataUrls && ex.customImageDataUrls.length > 0) {
    return ex.customImageDataUrls;
  }
  return ex.images ?? [];
}

export function customToCatalog(custom: CustomExercise): CatalogExercise {
  return {
    id: custom.id,
    nameEs: custom.nameEs,
    nameEn: custom.nameEs,
    primaryMuscles: custom.primaryMuscles,
    secondaryMuscles: custom.secondaryMuscles,
    equipment: custom.equipment,
    category: custom.category,
    level: 'Personal',
    mechanic: null,
    force: null,
    images: [],
    instructionsEs: custom.notes
      ? custom.notes.split('\n').filter(Boolean)
      : ['Ejercicio personalizado guardado en tu dispositivo.'],
    instructionsEn: [],
    curated: true,
    isCustom: true,
    customImageDataUrls: custom.imageDataUrls,
  };
}

export function buildFullCatalog(customExercises: CustomExercise[]): CatalogExercise[] {
  const customMapped = customExercises.map(customToCatalog);
  return [...customMapped, ...BASE_CATALOG];
}

export function buildCatalogMap(catalog: CatalogExercise[]): Map<string, CatalogExercise> {
  const map = new Map<string, CatalogExercise>();
  for (const item of catalog) {
    map.set(item.id, item);
  }
  return map;
}
