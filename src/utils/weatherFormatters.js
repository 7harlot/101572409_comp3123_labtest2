/**
 * weatherFormatters.js
 * --------------------
 * Pure helper functions (no React, no network) that turn raw OpenWeatherMap
 * numbers into display text. Pure = easy to unit test.
 *
 * We request data in OWM's DEFAULT units (Kelvin, metres/second), exactly like
 * the sample JSON, and convert here. That way the °C / °F toggle is instant and
 * never needs a second API call.
 */

export const UNIT_SYSTEMS = {
  metric: { key: 'metric', tempSymbol: '°C', speedLabel: 'km/h' },
  imperial: { key: 'imperial', tempSymbol: '°F', speedLabel: 'mph' },
};

/**
 * Kelvin -> Celsius or Fahrenheit, rounded to a whole number.
 * @param {number} kelvin
 * @param {'metric'|'imperial'} unitSystem
 * @returns {number|null} null when the input is missing
 */
export function convertKelvin(kelvin, unitSystem = 'metric') {
  if (typeof kelvin !== 'number' || Number.isNaN(kelvin)) return null;
  const celsius = kelvin - 273.15;
  const converted = unitSystem === 'imperial' ? (celsius * 9) / 5 + 32 : celsius;
  // Math.round(-0.4) is -0; adding 0 turns it into a plain 0 for display.
  return Math.round(converted) + 0;
}

/** "6°C" style string, or "--" if the value is missing. */
export function formatTemperature(kelvin, unitSystem = 'metric') {
  const value = convertKelvin(kelvin, unitSystem);
  return value === null ? '--' : `${value}${UNIT_SYSTEMS[unitSystem].tempSymbol}`;
}

/**
 * Metres/second -> km/h or mph, one decimal place.
 * @returns {string} e.g. "7.6 km/h"
 */
export function formatWindSpeed(metresPerSecond, unitSystem = 'metric') {
  if (typeof metresPerSecond !== 'number') return '--';
  const factor = unitSystem === 'imperial' ? 2.23694 : 3.6;
  return `${(metresPerSecond * factor).toFixed(1)} ${UNIT_SYSTEMS[unitSystem].speedLabel}`;
}

/** Wind degrees (0-360) -> 16-point compass label, e.g. 163 -> "SSE". */
export function degreesToCompass(degrees) {
  if (typeof degrees !== 'number') return '';
  const compassPoints = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ];
  // Each point covers 22.5°. The % 16 wraps 360° back to "N".
  const normalised = ((degrees % 360) + 360) % 360;
  return compassPoints[Math.round(normalised / 22.5) % 16];
}

/** Metres -> "10.0 km" (OWM caps visibility at 10 km). */
export function formatVisibility(metres) {
  if (typeof metres !== 'number') return '--';
  return `${(metres / 1000).toFixed(1)} km`;
}

/**
 * Shifts a UTC unix time into the CITY'S local time.
 * OWM gives `timezone` as seconds offset from UTC (Toronto = -18000).
 * We return a Date whose UTC fields hold the city's wall-clock values,
 * then always format it with timeZone: 'UTC' so the viewer's own zone
 * doesn't leak in.
 */
export function toCityDate(unixSeconds, timezoneOffsetSeconds = 0) {
  return new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
}

/** "7:48 AM" in the city's local time. */
export function formatCityTime(unixSeconds, timezoneOffsetSeconds) {
  if (typeof unixSeconds !== 'number') return '--';
  return toCityDate(unixSeconds, timezoneOffsetSeconds).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/** { weekday: "Thursday", fullDate: "12 Nov 2020" } in the city's local time. */
export function formatCityDate(unixSeconds, timezoneOffsetSeconds) {
  const cityDate = toCityDate(unixSeconds, timezoneOffsetSeconds);
  return {
    weekday: cityDate.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
    fullDate: cityDate.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }),
  };
}

/** "clear sky" -> "Clear Sky" */
export function toTitleCase(text = '') {
  return text.replace(/\b\w/g, (firstLetter) => firstLetter.toUpperCase());
}

/**
 * Groups the 3-hour forecast list into one summary per day (city local time).
 * For each day we keep the lowest min, the highest max, and the icon closest
 * to midday, which best represents "what the day looks like".
 *
 * @param {object} forecastResponse  raw /forecast response
 * @param {number} maxDays           how many days to return (default 5)
 * @returns {Array<{dateKey:string, dayLabel:string, tempMin:number, tempMax:number,
 *                  icon:string, description:string, pop:number}>}
 */
export function groupForecastByDay(forecastResponse, maxDays = 5) {
  const forecastSteps = forecastResponse?.list;
  if (!Array.isArray(forecastSteps) || forecastSteps.length === 0) return [];

  const timezoneOffset = forecastResponse.city?.timezone ?? 0;
  const daysByKey = new Map(); // Map keeps insertion order = chronological order

  for (const step of forecastSteps) {
    const cityDate = toCityDate(step.dt, timezoneOffset);
    const dateKey = cityDate.toISOString().slice(0, 10); // "YYYY-MM-DD"
    const hourOfDay = cityDate.getUTCHours();

    if (!daysByKey.has(dateKey)) {
      daysByKey.set(dateKey, {
        dateKey,
        dayLabel: cityDate.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
        tempMin: step.main.temp_min,
        tempMax: step.main.temp_max,
        icon: step.weather[0].icon,
        description: step.weather[0].description,
        pop: step.pop ?? 0,
        distanceFromNoon: Math.abs(hourOfDay - 12),
      });
      continue;
    }

    const day = daysByKey.get(dateKey);
    day.tempMin = Math.min(day.tempMin, step.main.temp_min);
    day.tempMax = Math.max(day.tempMax, step.main.temp_max);
    day.pop = Math.max(day.pop, step.pop ?? 0);

    const distanceFromNoon = Math.abs(hourOfDay - 12);
    if (distanceFromNoon < day.distanceFromNoon) {
      day.icon = step.weather[0].icon;
      day.description = step.weather[0].description;
      day.distanceFromNoon = distanceFromNoon;
    }
  }

  return [...daysByKey.values()]
    .slice(0, maxDays)
    .map(({ distanceFromNoon, ...publicFields }) => publicFields);
}

/**
 * Picks a visual theme from the OWM condition code.
 * Codes: https://openweathermap.org/weather-conditions
 *   2xx thunderstorm, 3xx drizzle, 5xx rain, 6xx snow, 7xx atmosphere (fog,
 *   haze...), 800 clear, 80x clouds. Icon codes ending in "n" mean night.
 * @returns {string} a CSS class suffix, e.g. "clear-day"
 */
export function pickTheme(conditionId, iconCode = '') {
  const isNight = iconCode.endsWith('n');
  if (typeof conditionId !== 'number') return 'default';
  if (conditionId >= 200 && conditionId < 300) return 'thunder';
  if (conditionId >= 300 && conditionId < 600) return 'rain';
  if (conditionId >= 600 && conditionId < 700) return 'snow';
  if (conditionId >= 700 && conditionId < 800) return 'mist';
  if (conditionId === 800) return isNight ? 'clear-night' : 'clear-day';
  if (conditionId > 800) return isNight ? 'clouds-night' : 'clouds-day';
  return 'default';
}
