import { describe, expect, it } from 'vitest';
import {
  convertKelvin, formatTemperature, formatWindSpeed, degreesToCompass, formatVisibility,
  formatCityTime, formatCityDate, toTitleCase, groupForecastByDay, pickTheme,
} from '../src/utils/weatherFormatters.js';
import { currentWeather, forecastResponse } from './fixtures.js';

describe('temperature conversion', () => {
  it('converts the sample Kelvin values', () => {
    expect(convertKelvin(279.11, 'metric')).toBe(6);
    expect(convertKelvin(279.11, 'imperial')).toBe(43);
    expect(formatTemperature(279.11)).toBe('6°C');
  });
  it('handles boundaries and avoids -0', () => {
    expect(convertKelvin(273.15)).toBe(0);
    expect(Object.is(convertKelvin(272.9), 0)).toBe(true);
    expect(convertKelvin(0)).toBe(-273);
  });
  it('returns null / "--" for missing or bad input', () => {
    expect(convertKelvin(undefined)).toBeNull();
    expect(convertKelvin('279')).toBeNull();
    expect(convertKelvin(NaN)).toBeNull();
    expect(formatTemperature(null)).toBe('--');
  });
});

describe('wind, compass and visibility', () => {
  it('formats wind speed in both systems', () => {
    expect(formatWindSpeed(2.1, 'metric')).toBe('7.6 km/h');
    expect(formatWindSpeed(2.1, 'imperial')).toBe('4.7 mph');
    expect(formatWindSpeed(undefined)).toBe('--');
  });
  it('maps degrees to compass points, including wrap-around', () => {
    expect(degreesToCompass(163)).toBe('SSE');
    expect(degreesToCompass(0)).toBe('N');
    expect(degreesToCompass(359)).toBe('N');
    expect(degreesToCompass(-90)).toBe('W');
    expect(degreesToCompass(undefined)).toBe('');
  });
  it('formats visibility', () => {
    expect(formatVisibility(10000)).toBe('10.0 km');
    expect(formatVisibility(null)).toBe('--');
  });
});

describe('city-local dates', () => {
  it('uses the city timezone, not the viewer timezone', () => {
    // sunrise 1605182924 UTC = 12 Nov 2020 12:08 UTC = 7:08 AM in Toronto
    expect(formatCityTime(currentWeather.sys.sunrise, currentWeather.timezone)).toBe('7:08 AM');
    expect(formatCityDate(currentWeather.dt, currentWeather.timezone)).toEqual({
      weekday: 'Thursday',
      fullDate: '12 Nov 2020',
    });
    expect(formatCityTime(undefined, 0)).toBe('--');
  });
  it('title-cases descriptions', () => {
    expect(toTitleCase('clear sky')).toBe('Clear Sky');
    expect(toTitleCase()).toBe('');
  });
});

describe('groupForecastByDay', () => {
  it('groups 3-hour steps into days with min/max, midday icon and max pop', () => {
    const days = groupForecastByDay(forecastResponse);
    expect(days).toHaveLength(2);
    expect(days[0]).toEqual({
      dateKey: '2020-11-13', dayLabel: 'Fri', tempMin: 270, tempMax: 282,
      icon: '04d', description: 'broken clouds', pop: 0.6,
    });
    expect(days[1].dateKey).toBe('2020-11-14');
  });
  it('respects maxDays and handles empty / malformed input', () => {
    expect(groupForecastByDay(forecastResponse, 1)).toHaveLength(1);
    expect(groupForecastByDay(null)).toEqual([]);
    expect(groupForecastByDay({ list: [] })).toEqual([]);
  });
});

describe('pickTheme', () => {
  it('maps OWM condition codes to themes', () => {
    expect(pickTheme(800, '01d')).toBe('clear-day');
    expect(pickTheme(800, '01n')).toBe('clear-night');
    expect(pickTheme(803, '04d')).toBe('clouds-day');
    expect(pickTheme(211)).toBe('thunder');
    expect(pickTheme(501)).toBe('rain');
    expect(pickTheme(301)).toBe('rain');
    expect(pickTheme(601)).toBe('snow');
    expect(pickTheme(741)).toBe('mist');
    expect(pickTheme(undefined)).toBe('default');
  });
});
