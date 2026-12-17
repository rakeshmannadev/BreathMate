import bundledTechniques from '@/data/breathing-techniques.json';
import { parseTechniqueCatalog } from '@/domain/breathing/catalogSchema';
import type {
  BreathingTechnique,
  TechniqueCategory,
} from '@/domain/breathing/types';

export interface TechniqueCatalogService {
  isLoaded: () => boolean;
  getLoadError: () => string | null;
  getAllTechniques: () => BreathingTechnique[];
  getTechniqueBySlug: (slug: string) => BreathingTechnique | undefined;
  getTechniqueById: (id: string) => BreathingTechnique | undefined;
  getFeaturedTechniques: () => BreathingTechnique[];
  getTechniquesByCategory: (
    category: TechniqueCategory
  ) => BreathingTechnique[];
  searchTechniques: (query: string) => BreathingTechnique[];
}

export interface CreateTechniqueCatalogOptions {
  throwOnErrorInDev?: boolean;
}

export function createTechniqueCatalogService(
  rawData: unknown,
  options: CreateTechniqueCatalogOptions = {}
): TechniqueCatalogService {
  const { throwOnErrorInDev = false } = options;
  const parsed = parseTechniqueCatalog(rawData);

  if (!parsed.ok && throwOnErrorInDev && typeof __DEV__ !== 'undefined' && __DEV__) {
    throw new Error(parsed.error);
  }

  const techniques: readonly BreathingTechnique[] = parsed.ok
    ? parsed.techniques
    : [];
  const loadError = parsed.ok ? null : parsed.error;

  const bySlug = new Map<string, BreathingTechnique>();
  const byId = new Map<string, BreathingTechnique>();
  for (const technique of techniques) {
    bySlug.set(technique.slug, technique);
    byId.set(technique.id, technique);
  }

  return {
    isLoaded: () => loadError === null,
    getLoadError: () => loadError,
    getAllTechniques: () => [...techniques],
    getTechniqueBySlug: (slug: string) => bySlug.get(slug),
    getTechniqueById: (id: string) => byId.get(id),
    getFeaturedTechniques: () =>
      techniques.filter((technique) => technique.isFeatured === true),
    getTechniquesByCategory: (category: TechniqueCategory) =>
      techniques.filter((technique) => technique.category === category),
    searchTechniques: (query: string) => {
      const normalized = query.trim().toLowerCase();
      if (!normalized) {
        return [...techniques];
      }

      return techniques.filter((technique) => {
        if (
          technique.name.toLowerCase().includes(normalized) ||
          technique.shortDescription.toLowerCase().includes(normalized) ||
          technique.description.toLowerCase().includes(normalized) ||
          technique.category.toLowerCase().includes(normalized)
        ) {
          return true;
        }
        return technique.tags.some((tag) =>
          tag.toLowerCase().includes(normalized)
        );
      });
    },
  };
}

export const techniqueCatalogService: TechniqueCatalogService =
  createTechniqueCatalogService(bundledTechniques, {
    throwOnErrorInDev: true,
  });
