import { fireEvent, render } from '@testing-library/react-native';

import { ExploreCatalogView } from '@/features/explore/ExploreCatalogView';

describe('ExploreCatalogView', () => {
  it('renders all bundled techniques and filters by category', async () => {
    const onSelectTechnique = jest.fn();
    const onToggleFavorite = jest.fn();

    const { getByText, queryByText, getByRole } = await render(
      <ExploreCatalogView
        favoriteIds={[]}
        onToggleFavorite={onToggleFavorite}
        onSelectTechnique={onSelectTechnique}
      />
    );

    expect(getByText('Gentle Paced Breathing')).toBeTruthy();
    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    expect(getByText('Box Breathing')).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Filter: Focus & energy' }));
    expect(getByText('Box Breathing')).toBeTruthy();
    expect(queryByText('Gentle Paced Breathing')).toBeNull();
  });

  it('filters by search query and shows empty state when nothing matches', async () => {
    const { getByLabelText, getByText, queryByText } = await render(
      <ExploreCatalogView
        favoriteIds={[]}
        onToggleFavorite={jest.fn()}
        onSelectTechnique={jest.fn()}
      />
    );

    await fireEvent.changeText(
      getByLabelText('Search breathing techniques'),
      '4-7-8'
    );
    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    expect(queryByText('Box Breathing')).toBeNull();

    await fireEvent.changeText(
      getByLabelText('Search breathing techniques'),
      'nonexistent-query'
    );
    expect(getByText('No matching techniques')).toBeTruthy();
  });

  it('toggles favourites and filters by Favourites chip', async () => {
    const onToggleFavorite = jest.fn();
    const { getByRole, getByText, queryByText } = await render(
      <ExploreCatalogView
        favoriteIds={['technique-four-seven-eight-v1']}
        onToggleFavorite={onToggleFavorite}
        onSelectTechnique={jest.fn()}
      />
    );

    await fireEvent.press(
      getByRole('button', {
        name: 'Add Gentle Paced Breathing to favourites',
      })
    );
    expect(onToggleFavorite).toHaveBeenCalledWith('technique-gentle-paced-v1');

    await fireEvent.press(getByRole('button', { name: 'Filter: Favourites' }));
    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    expect(queryByText('Gentle Paced Breathing')).toBeNull();
  });
});
