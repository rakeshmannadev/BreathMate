import { fireEvent, render } from '@testing-library/react-native';

import { PrimaryButton } from '@/components/common/Buttons';
import {
  EmptyStateView,
  ErrorStateView,
} from '@/components/common/StateViews';

describe('Common UI & state components', () => {
  it('renders PrimaryButton with accessible label and handles press', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <PrimaryButton
        label="Start breathing"
        accessibilityLabel="Start Gentle Paced Breathing"
        onPress={onPress}
      />
    );

    const button = getByRole('button', { name: 'Start Gentle Paced Breathing' });
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders EmptyStateView and triggers optional action', async () => {
    const onAction = jest.fn();
    const { getByText, getByRole } = await render(
      <EmptyStateView
        title="No completed sessions yet"
        description="Complete a session to see history."
        actionLabel="Browse techniques"
        onAction={onAction}
      />
    );

    expect(getByText('No completed sessions yet')).toBeTruthy();
    fireEvent.press(getByRole('button', { name: 'Browse techniques' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('renders ErrorStateView and triggers retry', async () => {
    const onRetry = jest.fn();
    const { getByText, getByRole } = await render(
      <ErrorStateView message="Local storage error" onRetry={onRetry} />
    );

    expect(getByText('Something went wrong')).toBeTruthy();
    expect(getByText('Local storage error')).toBeTruthy();
    fireEvent.press(getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
