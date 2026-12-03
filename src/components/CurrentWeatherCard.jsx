/**
 * CurrentWeatherCard: the big left panel (day, date, place, icon, temperature).
 * Props: current (raw /weather response), unitSystem
 */
import { iconUrl } from '../services/weatherApi.js';
import { formatCityDate, formatCityTime, formatTemperature, toTitleCase } from '../utils/weatherFormatters.js';

export default function CurrentWeatherCard({ current, unitSystem }) {
  const condition = current.weather[0]; // OWM always sends at least one entry
  const { weekday, fullDate } = formatCityDate(current.dt, current.timezone);

  return (
    <section className="current-card" aria-label={`Current weather in ${current.name}`}>
      <div>
        <h2 className="current-card__day">{weekday}</h2>
        <p className="current-card__date">{fullDate}</p>
        <p className="current-card__place">
          📍 {current.name}
          {current.sys?.country ? `, ${current.sys.country}` : ''}
        </p>
        <p className="current-card__updated">
          Updated {formatCityTime(current.dt, current.timezone)} local time
        </p>
      </div>

      <img
        className="current-card__icon"
        src={iconUrl(condition.icon, '4x')}
        alt={condition.description}
        width="160"
        height="160"
      />

      <div>
        <p className="current-card__temp">{formatTemperature(current.main.temp, unitSystem)}</p>
        <p className="current-card__condition">{toTitleCase(condition.description)}</p>
        <p className="current-card__range">
          H: {formatTemperature(current.main.temp_max, unitSystem)} · L:{' '}
          {formatTemperature(current.main.temp_min, unitSystem)}
        </p>
      </div>
    </section>
  );
}
