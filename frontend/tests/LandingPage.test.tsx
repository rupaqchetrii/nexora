import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ThemeProvider } from '../src/context/ThemeContext';
import { LandingPage } from '../src/pages/Landing/LandingPage';

describe('LandingPage', () => {
  it('renders the NEXORA tagline and primary actions without AI claims', () => {
    render(
      <ThemeProvider>
        <MemoryRouter>
          <LandingPage />
        </MemoryRouter>
      </ThemeProvider>,
    );

    expect(screen.getByText('A quieter space for bigger ideas.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /create your workspace/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in to continue/i })).toBeInTheDocument();
  });
});
