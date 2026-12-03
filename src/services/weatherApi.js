/**
 * weatherApi.js
 * -------------
 * Everything that talks to OpenWeatherMap lives here, so components never
 * build URLs or touch the API key themselves.
 *
 * Endpoints used (both work on the FREE plan):
 *   GET /data/2.5/weather   -> current weather (same shape as the sample JSON)
 *   GET /data/2.5/forecast  -> 5 days of 3-hour steps (we group them per day)
 *
 * Each call is wrapped in an RxJS Observable. Why not just return a Promise?
 * Because an Observable can be CANCELLED: when the user searches again before
 * the last request finished, switchMap() unsubscribes from the old Observable
 * and our teardown function aborts the HTTP request. No stale results, ever.
 */
import axios from 'axios';
import { Observable, forkJoin } from 'rxjs';

// HTTPS matters: the deployed site is served over HTTPS, and browsers block
// plain http:// API calls from an https:// page ("mixed content").
export const OWM_BASE_URL = 'https://api.openweathermap.org/data/2.5';

const owmClient = axios.create({
  baseURL: OWM_BASE_URL,
  timeout: 10000, // 10 s, so a hung request turns into a readable error
});

/** Reads the key at call time so tests can stub import.meta.env. */
function readApiKey() {
  return import.meta.env.VITE_OWM_API_KEY;
}

/**
 * Turns a search query into OpenWeatherMap query params.
 * @param {{city?: string, lat?: number, lon?: number}} query
 * @returns {object} params for axios
 */
export function buildLocationParams(query) {
  if (query && typeof query.lat === 'number' && typeof query.lon === 'number') {
    return { lat: query.lat, lon: query.lon };
  }
  const cityName = query?.city?.trim();
  if (!cityName) {
    throw new Error('Please type a city name.');
  }
  return { q: cityName };
}

/**
 * Translates axios errors into short messages a user can act on.
 * @param {unknown} error
 * @returns {string}
 */
export function toFriendlyErrorMessage(error) {
  if (axios.isCancel?.(error) || error?.name === 'CanceledError') {
    return 'Request cancelled.';
  }
  const statusCode = error?.response?.status;
  if (statusCode === 404) return 'City not found. Check the spelling and try again.';
  if (statusCode === 401) {
    return 'The API key was rejected. New OpenWeatherMap keys can take up to 2 hours to activate.';
  }
  if (statusCode === 429) return 'Too many requests. Wait a minute and try again.';
  if (error?.code === 'ECONNABORTED') return 'The weather service took too long to answer.';
  if (error?.request && !error?.response) return 'Network error. Check your internet connection.';
  return error?.message || 'Something went wrong while loading the weather.';
}

/**
 * GET a JSON resource as a cancellable Observable.
 * @param {string} path      e.g. '/weather'
 * @param {object} params    query string params (appid is added here)
 * @returns {Observable<object>}
 */
export function getJson$(path, params) {
  return new Observable((subscriber) => {
    const apiKey = readApiKey();
    if (!apiKey) {
      subscriber.error(
        new Error('Missing API key. Add VITE_OWM_API_KEY to your .env file (see README).'),
      );
      return undefined;
    }

    const abortController = new AbortController();

    owmClient
      .get(path, { params: { ...params, appid: apiKey }, signal: abortController.signal })
      .then((response) => {
        subscriber.next(response.data);
        subscriber.complete();
      })
      .catch((error) => {
        // Ignore errors caused by our own abort: nobody is listening anymore.
        if (!abortController.signal.aborted) {
          subscriber.error(new Error(toFriendlyErrorMessage(error)));
        }
      });

    // Teardown: runs when switchMap drops this request or the component unmounts.
    return () => abortController.abort();
  });
}

/**
 * Loads current weather AND the 5-day forecast in parallel.
 * forkJoin waits for both, then emits { current, forecast } once.
 * @param {{city?: string, lat?: number, lon?: number}} query
 * @returns {Observable<{current: object, forecast: object}>}
 */
export function fetchWeatherBundle$(query) {
  const locationParams = buildLocationParams(query);
  return forkJoin({
    current: getJson$('/weather', locationParams),
    forecast: getJson$('/forecast', locationParams),
  });
}

/** Official icon URL, e.g. iconUrl('10d') -> https://openweathermap.org/img/wn/10d@2x.png */
export function iconUrl(iconCode, size = '2x') {
  return `https://openweathermap.org/img/wn/${iconCode}@${size}.png`;
}
