/**
 * App: top-level component.
 * Owns the shared state (weather data via useWeatherSearch, unit system)
 * and passes it down to presentational components through props.
 */
import { useEffect, useMemo, useState } from 'react';
import { useWeatherSearch } from './hooks/useWeatherSearch.js';
import { groupForecastByDay, pickTheme } from './utils/weatherFormatters.js';
import SearchBar from './components/SearchBar.jsx';
import UnitToggle from './components/UnitToggle.jsx';
import CurrentWeatherCard from './components/CurrentWeatherCard.jsx';
import WeatherDetails from './components/WeatherDetails.jsx';
import ForecastStrip from './components/ForecastStrip.jsx';
import StatusBanner from './components/StatusBanner.jsx';

const DEFAULT_CITY = 'Toronto';

export default function App({ fetchBundle }) {
  const { status, current, forecast, error, searchCity, searchCoordinates, refresh } =
    useWeatherSearch(DEFAULT_CITY, fetchBundle);

  const [unitSystem, setUnitSystem] = useState('metric');

  // useMemo: only regroup the 40 forecast steps when the forecast changes,
  // not every time the °C/°F toggle re-renders the app.
  const forecastDays = useMemo(() => groupForecastByDay(forecast), [forecast]);

  const theme = current ? pickTheme(current.weather[0].id, current.weather[0].icon) : 'default';

  // Side effect: keep the browser tab title in sync with the shown city.
  useEffect(() => {
    if (current) document.title = `${current.name} weather | 101572409`;
  }, [current]);

  return (
    <div className={`app theme-${theme}`}>
      <header className="app__header">
        <h1>
          Weather <strong>Now</strong>
        </h1>
        <UnitToggle unitSystem={unitSystem} onChange={setUnitSystem} />
      </header>

      <main className="dashboard">
        {current ? (
          <CurrentWeatherCard current={current} unitSystem={unitSystem} />
        ) : (
          <section className="current-card current-card--empty">
            <p>{status === 'error' ? 'No data yet.' : 'Loading…'}</p>
          </section>
        )}

        <div className="panel">
          <SearchBar
            onSearchCity={searchCity}
            onSearchCoordinates={searchCoordinates}
            isLoading={status === 'loading'}
          />
          <StatusBanner status={status} error={error} onRetry={refresh} />
          {current && <ForecastStrip days={forecastDays} unitSystem={unitSystem} />}
          {current && <WeatherDetails current={current} unitSystem={unitSystem} />}
        </div>
      </main>

      <footer className="app__footer">
        Data from{' '}
        <a href="https://openweathermap.org/" target="_blank" rel="noreferrer">
          OpenWeatherMap
        </a>{' '}
        · COMP3123 Lab Test 2 · 101572409
      </footer>
    </div>
  );
}
