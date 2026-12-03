/**
 * SearchBar
 * Controlled input (its text lives in state) + "use my location" button.
 *
 * Props:
 *   onSearchCity(cityName)          called on submit with the trimmed city
 *   onSearchCoordinates(lat, lon)   called after the browser shares a location
 *   isLoading                        disables the buttons while a request runs
 */
import { useState } from 'react';

export default function SearchBar({ onSearchCity, onSearchCoordinates, isLoading }) {
  const [cityInput, setCityInput] = useState('');
  const [locationError, setLocationError] = useState('');

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    const trimmedCity = cityInput.trim();
    if (!trimmedCity) return;
    setLocationError('');
    onSearchCity(trimmedCity);
  }

  function handleUseMyLocation() {
    if (!('geolocation' in navigator)) {
      setLocationError('Your browser does not support location.');
      return;
    }
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => onSearchCoordinates(position.coords.latitude, position.coords.longitude),
      () => setLocationError('Location permission was denied.'),
      { timeout: 10000 },
    );
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <label htmlFor="city-search" className="visually-hidden">
        Search for a city
      </label>
      <input
        id="city-search"
        type="search"
        placeholder="Search a city, e.g. Toronto or Paris,FR"
        value={cityInput}
        onChange={(event) => setCityInput(event.target.value)}
        autoComplete="off"
        maxLength={80}
      />
      <button type="submit" disabled={isLoading || !cityInput.trim()}>
        Search
      </button>
      <button
        type="button"
        className="icon-button"
        onClick={handleUseMyLocation}
        disabled={isLoading}
        title="Use my location"
        aria-label="Use my location"
      >
        📍
      </button>
      {locationError && <p className="search-bar__error">{locationError}</p>}
    </form>
  );
}
