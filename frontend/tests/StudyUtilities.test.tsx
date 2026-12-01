import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../src/context/AuthContext';
import { StudyUtilitiesView } from '../src/pages/Workspace/StudyUtilitiesView';

describe('StudyUtilitiesView', () => {
  it('renders Focus Timer presets, Study Tasks form, and Reminders section', () => {
    render(
      <AuthProvider>
        <StudyUtilitiesView />
      </AuthProvider>,
    );

    expect(screen.getByText('Study Utilities')).toBeInTheDocument();
    expect(screen.getByTestId('timer-display')).toHaveTextContent('25:00');

    fireEvent.click(screen.getByRole('button', { name: 'Short Break (5m)' }));
    expect(screen.getByTestId('timer-display')).toHaveTextContent('05:00');

    expect(screen.getByPlaceholderText('Add a study task...')).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Reminder title/i)).toBeInTheDocument();
  });
});
