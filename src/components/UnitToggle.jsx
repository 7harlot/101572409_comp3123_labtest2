/**
 * UnitToggle: °C / °F switch.
 * Props: unitSystem ('metric'|'imperial'), onChange(newUnitSystem)
 */
export default function UnitToggle({ unitSystem, onChange }) {
  return (
    <div className="unit-toggle" role="group" aria-label="Temperature units">
      {[
        ['metric', '°C'],
        ['imperial', '°F'],
      ].map(([systemKey, label]) => (
        <button
          key={systemKey}
          type="button"
          className={unitSystem === systemKey ? 'is-active' : ''}
          aria-pressed={unitSystem === systemKey}
          onClick={() => onChange(systemKey)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
