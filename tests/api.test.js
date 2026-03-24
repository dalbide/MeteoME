import { rest } from 'msw';
import { server } from './setupTests.js';
import { geocodeCity, fetchCurrentWeather, getCityCurrentWeather } from '../src/api.js';

const GEO_BASE = 'https://geocoding-api.open-meteo.com/v1/search';
const METEO_BASE = 'https://api.open-meteo.com/v1/forecast';

describe('api.js integration', () => {
  test('geocodeCity: trova Milano e ritorna coordinate', async () => {
    server.use(
      rest.get(GEO_BASE, (req, res, ctx) => {
        const name = req.url.searchParams.get('name');
        if (name === 'Milano') {
          return res(
            ctx.json({
              results: [
                { name: 'Milano', latitude: 45.46, longitude: 9.19, country: 'Italia', admin1: 'Lombardia' }
              ]
            })
          );
        }
        return res(ctx.json({ results: [] }));
      })
    );

    const place = await geocodeCity('Milano');
    expect(place.name).toBe('Milano');
    expect(place.latitude).toBeCloseTo(45.46, 2);
    expect(place.longitude).toBeCloseTo(9.19, 2);
    expect(place.country).toBe('Italia');
  });

  test('fetchCurrentWeather: ritorna blocco current_weather', async () => {
    server.use(
      rest.get(METEO_BASE, (_req, res, ctx) => {
        return res(ctx.json({
          current_weather: {
            temperature: 14.2, windspeed: 3.6, winddirection: 210, weathercode: 2, time: '2026-03-23T10:00'
          }
        }));
      })
    );

    const cw = await fetchCurrentWeather(45.46, 9.19);
    expect(cw.temperature).toBe(14.2);
    expect(cw.weathercode).toBe(2);
    expect(cw.time).toBe('2026-03-23T10:00');
  });

  test('getCityCurrentWeather: flow completo e normalizzazione', async () => {
    server.use(
      rest.get(GEO_BASE, (_req, res, ctx) =>
        res(ctx.json({ results: [{ name: 'Milano', latitude: 45.46, longitude: 9.19, country: 'Italia', admin1: 'Lombardia' }] }))
      ),
      rest.get(METEO_BASE, (_req, res, ctx) =>
        res(ctx.json({ current_weather: { temperature: 14.2, windspeed: 3.6, winddirection: 210, weathercode: 2, time: '2026-03-23T10:00' } }))
      )
    );

    const data = await getCityCurrentWeather('Milano');
    expect(data.title).toMatch(/Milano/);
    expect(data.current.temperature).toBe(14.2);
    expect(data.current.description).toBeDefined(); // mappata dal weathercode
  });

  test('getCityCurrentWeather: città non trovata → errore', async () => {
    server.use(
      rest.get(GEO_BASE, (_req, res, ctx) => res(ctx.json({ results: [] })))
    );
    await expect(getCityCurrentWeather('XyzAbc')).rejects.toThrow(/non è stata trovata/i);
  });

  test('fetchCurrentWeather: 500 API → errore chiaro', async () => {
    server.use(
      rest.get(METEO_BASE, (_req, res, ctx) => res(ctx.status(500)))
    );
    await expect(fetchCurrentWeather(1, 1)).rejects.toThrow(/recupero dei dati meteo/i);
  });
});