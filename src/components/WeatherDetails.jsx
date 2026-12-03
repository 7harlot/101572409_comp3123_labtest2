/**
 * WeatherDetails: grid of every other useful field in the /weather response.
 * Props: current (raw /weather response), unitSystem
 */
import {
  degreesToCompass,
  formatCityTime,
  formatTemperature,
  formatVisibility,
  formatWindSpeed,
} from '../utils/weatherFormatters.js';

export default function WeatherDetails({ current, unitSystem }) {
  const { main, wind, clouds, sys, coord, visibility, timezone } = current;

  // One array drives the whole grid, so adding a field is a one-line change.
  const detailRows = [
    { icon: '🌡️', label: 'Feels like', value: formatTemperature(main.feels_like, unitSystem) },
    { icon: '💧', label: 'Humidity', value: `${main.humidity}%` },
    {
      icon: '🌬️',
      label: 'Wind',
      value: `${formatWindSpeed(wind?.speed, unitSystem)} ${degreesToCompass(wind?.deg)}`.trim(),
    },
    { icon: '⏲️', label: 'Pressure', value: `${main.pressure} hPa` },
    { icon: '👁️', label: 'Visibility', value: formatVisibility(visibility) },
    { icon: '☁️', label: 'Cloud cover', value: `${clouds?.all ?? 0}%` },
    { icon: '🌅', label: 'Sunrise', value: formatCityTime(sys?.sunrise, timezone) },
    { icon: '🌇', label: 'Sunset', value: formatCityTime(sys?.sunset, timezone) },
    {
      icon: '🧭',
      label: 'Coordinates',
      value: `${coord.lat.toFixed(2)}, ${coord.lon.toFixed(2)}`,
    },
  ];

  return (
    <section className="details" aria-label="Weather details">
      <dl className="details__grid">
        {detailRows.map((row) => (
          <div className="details__item" key={row.label}>
            <dt>
              <span aria-hidden="true">{row.icon}</span> {row.label}
            </dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
