import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('mostra o nome do produto como título principal', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Romper por Dentro' }),
    ).toBeInTheDocument();
  });

  it('tem uma região principal para leitores de tela', () => {
    render(<App />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
