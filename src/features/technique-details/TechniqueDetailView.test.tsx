import { fireEvent, render } from '@testing-library/react-native';

import { TechniqueDetailView } from '@/features/technique-details/TechniqueDetailView';
import { techniqueCatalogService } from '@/services/techniqueCatalog.service';

describe('TechniqueDetailView', () => {
  it('displays phase sequence, instructions, safety notes, and starts with selected duration', async () => {
    const technique =
      techniqueCatalogService.getTechniqueBySlug('four-seven-eight')!;
    const onStartSession = jest.fn();
    const onToggleFavorite = jest.fn();

    const { getByText, getByRole } = await render(
      <TechniqueDetailView
        technique={technique}
        isFavorite={false}
        defaultDurationMinutes={3}
        onToggleFavorite={onToggleFavorite}
        onStartSession={onStartSession}
      />
    );

    expect(getByText('4-7-8 Breathing')).toBeTruthy();
    expect(getByText('19s cycle')).toBeTruthy();
    expect(getByText('Breathe in gently through your nose')).toBeTruthy();
    expect(getByText('Pause gently; never strain')).toBeTruthy();
    expect(getByText('Breathe out gently through your mouth')).toBeTruthy();
    expect(
      getByText(/This technique includes a breath-hold phase/i)
    ).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: '5 minute session' }));
    await fireEvent.press(
      getByRole('button', { name: 'Start 5-minute 4-7-8 Breathing session' })
    );
    expect(onStartSession).toHaveBeenCalledWith(technique, 5);
  });
});
