# Weather Now: COMP3123 Lab Test 2

**Student:** 101572409 · **Course:** COMP 3123 Full Stack Development I

A React weather app that shows the **current weather** and a **5-day forecast** for any city.
Search by name, or use your browser location. The background theme changes with the weather
(clear day/night, clouds, rain, thunder, snow, mist).

- **Live app:** https://101572409comp3123labtest2.vercel.app/
- **GitHub:** https://github.com/7harlot/101572409_comp3123_labtest2

## API used

**OpenWeatherMap** (free plan):

| Endpoint | Used for |
|---|---|
| `GET https://api.openweathermap.org/data/2.5/weather?q={city}&appid={key}` | Current weather (main card + details) |
| `GET https://api.openweathermap.org/data/2.5/forecast?q={city}&appid={key}` | 5-day / 3-hour forecast, grouped per day |
| `https://openweathermap.org/img/wn/{icon}@2x.png` | Official weather icons |

Both endpoints also accept `lat` and `lon` instead of `q`, which the "use my location" button uses.

## Features

- Current conditions: temperature, description, icon, high/low, city and country, local date and time
- Details: feels like, humidity, wind speed + compass direction, pressure, visibility, cloud cover, sunrise, sunset, coordinates
- 5-day forecast strip with daily high/low, icon and chance of precipitation
- City search (supports `City,CountryCode`, e.g. `London,CA`) and geolocation
- °C / °F toggle that converts instantly (no extra API call)
- Weather-based themes, Poppins font, glass-style layout, responsive down to phone size
- Friendly errors: city not found, invalid/inactive API key, rate limit, network errors, with a retry button

## Tech stack and how the React requirements are met

| Requirement | Where |
|---|---|
| **State** (`useState`) | `App.jsx` (unit system), `SearchBar.jsx` (input text), `useWeatherSearch.js` (weather data, status, error) |
| **Effects / lifecycle** (`useEffect`) | `useWeatherSearch.js` subscribes on mount, loads Toronto, and unsubscribes on unmount. `App.jsx` updates the tab title when the city changes. |
| **Props** | `App` passes data and callbacks to `SearchBar`, `CurrentWeatherCard`, `WeatherDetails`, `ForecastStrip`, `UnitToggle`, `StatusBanner` |
| **RxJS observables** | `services/weatherStream.js`: searches flow through a `Subject` → `filter` → `switchMap` → `forkJoin` (current + forecast in parallel). `switchMap` cancels the previous request when you search again, and `services/weatherApi.js` wraps axios in an `Observable` that aborts the HTTP call on unsubscribe. |
| **API calls** | `axios` (in `services/weatherApi.js`) |

Built with **Vite + React 19**, **axios**, **RxJS 7**, tested with **Vitest** + Testing Library.

## Project structure

```
src/
  App.jsx                     top-level layout and shared state
  main.jsx                    React entry point
  components/                 presentational components (props in, UI out)
    SearchBar.jsx  UnitToggle.jsx  CurrentWeatherCard.jsx
    WeatherDetails.jsx  ForecastStrip.jsx  StatusBanner.jsx
  hooks/useWeatherSearch.js   connects the RxJS stream to React state
  services/weatherApi.js      axios + OpenWeatherMap calls as cancellable Observables
  services/weatherStream.js   the RxJS search pipeline
  utils/weatherFormatters.js  unit conversion, dates, forecast grouping, theme picking
  styles/app.css              themes and layout
test/                         unit + component tests (use the sample JSON from the lab sheet)
postman/                      Postman collection for the API requests
```

## Setup (run locally)

Requires Node.js 20.19+ (or 22+).

```bash
git clone https://github.com/7harlot/101572409_comp3123_labtest2.git
cd 101572409_comp3123_labtest2
npm install
cp .env.example .env        # then paste your key into .env
npm run dev                 # opens on http://localhost:5173
```

Other scripts: `npm test` (22 tests), `npm run build` (production build to `dist/`), `npm run preview`.

## Deployment (Vercel)

1. Import the GitHub repo in Vercel. It detects Vite automatically (build `npm run build`, output `dist`).
2. Add the environment variable `VITE_OWM_API_KEY` under **Settings → Environment Variables**.
3. Deploy (redeploy after adding or changing the variable, because Vite bakes it in at build time).

## Screenshots

| Screen | Description |
|---|---|
| ![Toronto in Celsius](screenshots/c_weather_live.png) | Default view on load: Toronto current weather (°C), 5-day forecast and the details grid |
| ![Search: Tokyo](screenshots/02-search-tokyo.jpg) | After searching "Tokyo": data, local date/time and the theme all change (clear-night background) |
| ![Fahrenheit](screenshots/f_weather.png) | °F toggle: temperatures and wind convert instantly without a new API call |
| ![City not found](screenshots/error_city_not_found.png) | Searching a city that doesn't exist shows a friendly error and keeps the last good data on screen |
| ![Mobile](screenshots/05-mobile.png) | Responsive layout at phone width (375px): cards stack vertically |
| ![Postman current](screenshots/06-postman-current.png) | Postman: `GET /data/2.5/weather?q=Toronto` (current weather) |
| ![Postman forecast](screenshots/07-postman-forecast.png) | Postman: `GET /data/2.5/forecast?q=Toronto` (5-day forecast) |
| ![Postman 404](screenshots/09-postman-404.png) | Postman: unknown city returns `404 city not found` (the app turns this into a friendly message) |
| ![Postman runner](screenshots/08-postman-runner.png) | Postman Collection Runner: all three requests (current 200, forecast 200, unknown city 404) |

## Notes and assumptions

- The API returns Kelvin by default (same as the sample JSON). The app keeps Kelvin and converts on screen, so switching units never calls the API again.
- All dates and times are shown in the **city's** local time using the `timezone` offset from the API.
- The free `/forecast` endpoint gives 3-hour steps. Each day shows the lowest min, highest max, and the icon closest to midday.
- The API key lives in `.env` (git-ignored) and in Vercel's environment settings, never in the repo. Because this is a front-end-only app, the key is still visible in the browser's network tab. That is normal for a free OpenWeatherMap key; a production app would hide it behind a small server-side proxy.
- All requests use HTTPS so the deployed (HTTPS) site doesn't hit mixed-content blocking.
