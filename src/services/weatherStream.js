/**
 * weatherStream.js
 * ----------------
 * The RxJS heart of the app. It is a plain function (no React) so it can be
 * unit tested with fake fetchers.
 *
 *   searchQuery$  --filter--> valid queries only
 *                 --switchMap--> start a request, CANCEL the previous one
 *                                emit: loading -> success | error
 *
 * Why switchMap? If you search "Paris" then quickly "Tokyo", the Paris request
 * is aborted and only Tokyo can ever reach the screen.
 */
import { defer, of } from 'rxjs';
import { catchError, filter, map, startWith, switchMap } from 'rxjs/operators';
import { fetchWeatherBundle$ } from './weatherApi.js';

/** A query is valid if it has a non-empty city OR numeric lat/lon. */
export function isValidQuery(query) {
  if (!query) return false;
  if (typeof query.lat === 'number' && typeof query.lon === 'number') return true;
  return typeof query.city === 'string' && query.city.trim().length > 0;
}

/**
 * @param {import('rxjs').Observable<object>} searchQuery$  stream of {city} or {lat, lon}
 * @param {(query: object) => import('rxjs').Observable<{current, forecast}>} fetchBundle
 * @returns {import('rxjs').Observable<{status: 'loading'|'success'|'error', query: object,
 *            data?: {current: object, forecast: object}, error?: string}>}
 */
export function createWeatherStream(searchQuery$, fetchBundle = fetchWeatherBundle$) {
  return searchQuery$.pipe(
    filter(isValidQuery),
    switchMap((query) =>
      // defer() so a synchronous throw inside fetchBundle becomes a normal
      // stream error that catchError can handle (instead of crashing).
      defer(() => fetchBundle(query)).pipe(
        map((data) => ({ status: 'success', query, data })),
        // catchError INSIDE switchMap: one failed search must not kill the
        // outer stream, so the next search still works.
        catchError((error) => of({ status: 'error', query, error: error.message })),
        startWith({ status: 'loading', query }),
      ),
    ),
  );
}
