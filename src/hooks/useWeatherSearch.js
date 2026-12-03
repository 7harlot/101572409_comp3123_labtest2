/**
 * useWeatherSearch.js
 * -------------------
 * Custom hook that connects the RxJS stream to React state.
 *
 * Lifecycle (the hooks version of componentDidMount / componentWillUnmount):
 *   mount   -> subscribe to the stream, then search the default city
 *   unmount -> unsubscribe, which also aborts any in-flight HTTP request
 */
import { useCallback, useEffect, useState } from 'react';
import { Subject } from 'rxjs';
import { createWeatherStream } from '../services/weatherStream.js';

/**
 * @param {string} initialCity  city loaded when the app first opens
 * @param {Function} [fetchBundle] optional fetcher override (used by tests)
 */
export function useWeatherSearch(initialCity, fetchBundle) {
  // useState with an initialiser creates the Subject ONCE per component.
  const [searchQuery$] = useState(() => new Subject());

  const [weatherState, setWeatherState] = useState({
    status: 'idle', // idle | loading | success | error
    current: null,
    forecast: null,
    error: null,
    lastQuery: null,
  });

  useEffect(() => {
    const subscription = createWeatherStream(searchQuery$, fetchBundle).subscribe((update) => {
      setWeatherState((previous) => {
        if (update.status === 'loading') {
          // Keep the old data on screen while the new city loads (no blank flash).
          return { ...previous, status: 'loading', error: null, lastQuery: update.query };
        }
        if (update.status === 'success') {
          return {
            status: 'success',
            current: update.data.current,
            forecast: update.data.forecast,
            error: null,
            lastQuery: update.query,
          };
        }
        return { ...previous, status: 'error', error: update.error, lastQuery: update.query };
      });
    });

    // Load the default city on first render.
    searchQuery$.next({ city: initialCity });

    return () => subscription.unsubscribe();
  }, [searchQuery$, initialCity, fetchBundle]);

  const searchCity = useCallback((cityName) => searchQuery$.next({ city: cityName }), [searchQuery$]);

  const searchCoordinates = useCallback(
    (latitude, longitude) => searchQuery$.next({ lat: latitude, lon: longitude }),
    [searchQuery$],
  );

  const refresh = useCallback(() => {
    if (weatherState.lastQuery) searchQuery$.next({ ...weatherState.lastQuery });
  }, [searchQuery$, weatherState.lastQuery]);

  return { ...weatherState, searchCity, searchCoordinates, refresh };
}
