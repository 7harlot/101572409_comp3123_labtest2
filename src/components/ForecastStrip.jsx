/**
 * ForecastStrip: one tile per day for the next 5 days.
 * Props: days (output of groupForecastByDay), unitSystem
 */
import { iconUrl } from '../services/weatherApi.js';
import { convertKelvin } from '../utils/weatherFormatters.js';

export default function ForecastStrip({ days, unitSystem }) {
  if (!days.length) return null;

  return (
    <section className="forecast" aria-label="5-day forecast">
      <h3 className="section-title">5-day forecast</h3>
      <ol className="forecast__list">
        {days.map((day, index) => (
          <li key={day.dateKey} className={`forecast__day ${index === 0 ? 'is-today' : ''}`}>
            <span className="forecast__label">{index === 0 ? 'Today' : day.dayLabel}</span>
            <img src={iconUrl(day.icon)} alt={day.description} width="56" height="56" />
            <span className="forecast__temps">
              <strong>{convertKelvin(day.tempMax, unitSystem)}°</strong>{' '}
              <span>{convertKelvin(day.tempMin, unitSystem)}°</span>
            </span>
            {day.pop >= 0.2 && (
              <span className="forecast__pop" title="Chance of precipitation">
                💧{Math.round(day.pop * 100)}%
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
