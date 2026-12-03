// Test data: the real sample /weather response from the lab sheet, plus a
// small fake /forecast response shaped like the real one.
import sampleCurrentWeather from './sampleCurrentWeather.json';

export const currentWeather = sampleCurrentWeather;

// Two days of 3-hour steps in Toronto (UTC-5). dt values are UTC seconds.
const dayOneMidnightUtc = Date.UTC(2020, 10, 13, 5, 0, 0) / 1000; // 13 Nov 00:00 Toronto
export const forecastResponse = {
  city: { name: 'Toronto', timezone: -18000 },
  list: Array.from({ length: 16 }, (_, stepIndex) => ({
    dt: dayOneMidnightUtc + stepIndex * 3 * 3600,
    main: { temp_min: 270 + stepIndex, temp_max: 275 + stepIndex },
    weather: [{ icon: stepIndex === 4 ? '04d' : '01n', description: stepIndex === 4 ? 'broken clouds' : 'clear sky' }],
    pop: stepIndex === 5 ? 0.6 : 0,
  })),
};
