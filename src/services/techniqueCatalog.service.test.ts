import {
  createTechniqueCatalogService,
  techniqueCatalogService,
} from '@/services/techniqueCatalog.service';

describe('techniqueCatalogService', () => {
  it('loads all bundled techniques sorted by sortOrder', () => {
    expect(techniqueCatalogService.isLoaded()).toBe(true);
    expect(techniqueCatalogService.getLoadError()).toBeNull();

    const all = techniqueCatalogService.getAllTechniques();
    expect(all).toHaveLength(10);
    expect(all.map((t) => t.sortOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('finds techniques by slug and id', () => {
    const fourSevenEight =
      techniqueCatalogService.getTechniqueBySlug('four-seven-eight');
    expect(fourSevenEight).toBeDefined();
    expect(fourSevenEight?.name).toBe('4-7-8 Breathing');

    const byId = techniqueCatalogService.getTechniqueById(
      'technique-gentle-paced-v1'
    );
    expect(byId?.slug).toBe('gentle-paced-breathing');

    expect(
      techniqueCatalogService.getTechniqueBySlug('non-existent')
    ).toBeUndefined();
  });

  it('returns featured techniques and filters by category', () => {
    const featured = techniqueCatalogService.getFeaturedTechniques();
    expect(featured.map((t) => t.slug)).toEqual([
      'gentle-paced-breathing',
      'extended-exhale',
      'four-seven-eight',
      'physiological-sigh',
    ]);

    const focus = techniqueCatalogService.getTechniquesByCategory('focus');
    expect(focus.map((t) => t.slug)).toEqual([
      'box-breathing',
      'morning-energy-breath',
      'post-meeting-reset',
    ]);
  });

  it('searches techniques case-insensitively across name, description, category, and tags', () => {
    expect(
      techniqueCatalogService.searchTechniques('4-7-8').map((t) => t.slug)
    ).toEqual(['four-seven-eight']);

    expect(
      techniqueCatalogService.searchTechniques('no-hold').map((t) => t.slug)
    ).toEqual([
      'gentle-paced-breathing',
      'extended-exhale',
      'physiological-sigh',
      'coherent-breathing',
      'sama-vritti',
      'morning-energy-breath',
    ]);

    expect(techniqueCatalogService.searchTechniques('   ')).toHaveLength(10);
  });

  it('returns a recoverable error state when given invalid catalogue data in non-throwing mode', () => {
    const invalidService = createTechniqueCatalogService(
      { invalid: true },
      { throwOnErrorInDev: false }
    );

    expect(invalidService.isLoaded()).toBe(false);
    expect(invalidService.getLoadError()).toContain(
      'Invalid breathing technique catalogue'
    );
    expect(invalidService.getAllTechniques()).toEqual([]);
    expect(invalidService.getTechniqueBySlug('four-seven-eight')).toBeUndefined();
  });
});
