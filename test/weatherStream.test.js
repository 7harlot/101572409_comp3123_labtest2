import { describe, expect, it, vi } from 'vitest';
import { Observable, Subject, of, throwError } from 'rxjs';
import { createWeatherStream, isValidQuery } from '../src/services/weatherStream.js';
import { buildLocationParams, toFriendlyErrorMessage } from '../src/services/weatherApi.js';

describe('isValidQuery / buildLocationParams', () => {
  it('accepts city or coordinates, rejects blanks', () => {
    expect(isValidQuery({ city: 'Toronto' })).toBe(true);
    expect(isValidQuery({ lat: 43.7, lon: -79.4 })).toBe(true);
    expect(isValidQuery({ city: '   ' })).toBe(false);
    expect(isValidQuery(null)).toBe(false);
    expect(isValidQuery({ lat: '43' , lon: 1 })).toBe(false);
  });
  it('builds OWM params', () => {
    expect(buildLocationParams({ city: '  Paris,FR ' })).toEqual({ q: 'Paris,FR' });
    expect(buildLocationParams({ lat: 1, lon: 2 })).toEqual({ lat: 1, lon: 2 });
    expect(() => buildLocationParams({ city: '' })).toThrow('Please type a city name.');
  });
});

describe('toFriendlyErrorMessage', () => {
  it('explains common HTTP failures', () => {
    expect(toFriendlyErrorMessage({ response: { status: 404 } })).toMatch(/City not found/);
    expect(toFriendlyErrorMessage({ response: { status: 401 } })).toMatch(/API key/);
    expect(toFriendlyErrorMessage({ response: { status: 429 } })).toMatch(/Too many/);
    expect(toFriendlyErrorMessage({ request: {} })).toMatch(/Network error/);
    expect(toFriendlyErrorMessage({})).toMatch(/Something went wrong/);
  });
});

describe('createWeatherStream', () => {
  it('emits loading then success', () => {
    const search$ = new Subject();
    const updates = [];
    createWeatherStream(search$, () => of({ current: 1, forecast: 2 })).subscribe((u) => updates.push(u));
    search$.next({ city: 'Toronto' });
    expect(updates.map((u) => u.status)).toEqual(['loading', 'success']);
    expect(updates[1].data).toEqual({ current: 1, forecast: 2 });
  });

  it('ignores blank searches', () => {
    const search$ = new Subject();
    const fetchBundle = vi.fn(() => of({}));
    createWeatherStream(search$, fetchBundle).subscribe();
    search$.next({ city: '  ' });
    expect(fetchBundle).not.toHaveBeenCalled();
  });

  it('turns errors into an error update and keeps working afterwards', () => {
    const search$ = new Subject();
    const updates = [];
    const fetchBundle = (query) =>
      query.city === 'Nowhere' ? throwError(() => new Error('City not found.')) : of({ ok: true });
    createWeatherStream(search$, fetchBundle).subscribe((u) => updates.push(u));
    search$.next({ city: 'Nowhere' });
    search$.next({ city: 'Toronto' });
    expect(updates.map((u) => u.status)).toEqual(['loading', 'error', 'loading', 'success']);
    expect(updates[1].error).toBe('City not found.');
  });

  it('handles a synchronous throw from the fetcher', () => {
    const search$ = new Subject();
    const updates = [];
    createWeatherStream(search$, () => { throw new Error('boom'); }).subscribe((u) => updates.push(u));
    search$.next({ city: 'X' });
    expect(updates[1]).toMatchObject({ status: 'error', error: 'boom' });
  });

  it('cancels the previous request when a new search arrives (switchMap)', () => {
    const search$ = new Subject();
    const teardowns = [];
    const pending = {};
    const fetchBundle = (query) =>
      new Observable((subscriber) => {
        pending[query.city] = subscriber;
        return () => teardowns.push(query.city);
      });
    const updates = [];
    createWeatherStream(search$, fetchBundle).subscribe((u) => updates.push(u));
    search$.next({ city: 'Paris' });
    search$.next({ city: 'Tokyo' });
    expect(teardowns).toEqual(['Paris']); // Paris request aborted
    pending.Paris.next({ stale: true }); // late Paris answer is ignored
    pending.Tokyo.next({ fresh: true });
    const successes = updates.filter((u) => u.status === 'success');
    expect(successes).toHaveLength(1);
    expect(successes[0].data).toEqual({ fresh: true });
  });
});
