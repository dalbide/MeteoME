import { getCityCurrentWeather } from './src/api.js';

(async () => {
  try {
    const r = await getCityCurrentWeather('Tokyo');
    console.log('OK', r.title, r.current.temperature, r.current.description);
  } catch (err) {
    console.error('ERR', err.message);
  }
})();