import { describe, expect, it } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { of, throwError } from 'rxjs';
import App from '../src/App.jsx';
import { currentWeather, forecastResponse } from './fixtures.js';

// Fake fetcher: Toronto succeeds, anything else is "not found".
const fakeFetchBundle = (query) =>
  query.city === 'Toronto'
    ? of({ current: currentWeather, forecast: forecastResponse })
    : throwError(() => new Error('City not found. Check the spelling and try again.'));

describe('<App />', () => {
  it('loads Toronto on mount and shows the key fields', async () => {
    render(<App fetchBundle={fakeFetchBundle} />);
    expect(await screen.findByText('6°C')).toBeInTheDocument();
    expect(screen.getByText('Clear Sky')).toBeInTheDocument();
    expect(screen.getByText(/Toronto, CA/)).toBeInTheDocument();
    expect(screen.getByText('65%')).toBeInTheDocument(); // humidity
    expect(screen.getAllByAltText('clear sky')[0]).toHaveAttribute(
      'src', 'https://openweathermap.org/img/wn/01n@4x.png',
    );
    expect(screen.getByText('Today')).toBeInTheDocument(); // forecast strip
  });

  it('switches to Fahrenheit without refetching', async () => {
    render(<App fetchBundle={fakeFetchBundle} />);
    await screen.findByText('6°C');
    fireEvent.click(screen.getByRole('button', { name: '°F' }));
    expect(screen.getByText('43°F')).toBeInTheDocument();
  });

  it('shows an error for an unknown city but keeps the old data', async () => {
    render(<App fetchBundle={fakeFetchBundle} />);
    await screen.findByText('6°C');
    fireEvent.change(screen.getByLabelText('Search for a city'), { target: { value: 'Atlantisss' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('City not found');
    expect(screen.getByText('6°C')).toBeInTheDocument();
  });
});
