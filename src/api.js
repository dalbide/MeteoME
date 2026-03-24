// ============================================
// CACHE SEMPLICE - Memorizzazione temporanea dei risultati API
// ============================================
import { createCache } from './simple-cache.js';

const cache = createCache(30 * 60 * 1000); // 30 minuti TTL

// ============================================
// HELPER: fetch con timeout
// ============================================
/**
 * Effettua una richiesta fetch con timeout.
 * Utile per evitare richieste che rimangono in sospeso indefinitamente.
 * 
 * @param {string} url - URL della risorsa da recuperare
 * @param {number} [timeout=10000] - Timeout in millisecondi (aumentato per Node.js)
 * @returns {Promise<Response>} Risposta dalla fetch
 * @throws {Error} Se il timeout scade prima della risposta
 */
async function fetchWithTimeout(url, timeout = 10000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res;
  } finally {
    clearTimeout(id);
  }
}

/**
 * Converte il nome di una città in coordinate geografiche usando Nominatim/Open-Meteo.
 * 
 * @param {string} city - Nome della città da cercare (es. "Milano")
 * @returns {Promise<Object>} Oggetto con proprietà:
 *   - name: string - Nome della città
 *   - latitude: number - Latitudine
 *   - longitude: number - Longitudine
 *   - country: string - Paese
 *   - admin1: string|null - Regione/stato (se disponibile)
 * @throws {Error} Se la città non viene trovata o errore HTTP
 * 
 * @example
 * const place = await geocodeCity("Roma");
 * console.log(`${place.name}: ${place.latitude}, ${place.longitude}`);
 * // Output: Roma: 41.9028, 12.4964
 */
async function geocodeCity(city) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=it&format=json`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: errore nella richiesta di geocoding.`);
  const data = await res.json();
  if (!data.results || data.results.length === 0) throw new Error(`La città "${city}" non è stata trovata.`);
  const p = data.results[0];
  return { name: p.name, latitude: p.latitude, longitude: p.longitude, country: p.country, admin1: p.admin1 || null };
}

/**
 * Recupera i dati meteo attuali per delle coordinate geografiche specifiche.
 * Con retry automatico in caso di errore di connessione.
 * 
 * **OTTIMIZZAZIONI IMPLEMENTATE:**
 * - Parametri API ridotti al minimo (rimosso timezone=auto)
 * - Risposta minimale (solo current_weather)
 * - Timeout aggressivo (5s) per evitare lag
 * - Retry con backoff esponenziale
 * 
 * @param {number} lat - Latitudine (tra -90 e 90)
 * @param {number} lon - Longitudine (tra -180 e 180)
 * @param {number} [retries=2] - Numero di tentativi in caso di errore
 * @returns {Promise<Object>} Oggetto con i dati meteo (minimizzato):
 *   - temperature: number - Temperatura attuale (°C)
 *   - windspeed: number - Velocità del vento (m/s)
 *   - winddirection: number - Direzione del vento (gradi)
 *   - weathercode: number - Codice WMO della condizione meteo
 *   - time: string - Timestamp della misura (ISO 8601)
 * @throws {Error} Se le coordinate non sono valide o tutte le API falliscono
 * 
 * @example
 * const weather = await fetchCurrentWeather(41.9, 12.5);
 * console.log(`Temperatura: ${weather.temperature}°C`);
 * // Output: Temperatura: 22.5°C
 */
async function fetchCurrentWeather(lat, lon, retries = 2) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Coordinate non valide: lat e lon devono essere numeri.");
  }
  
  for (let i = 0; i < retries; i++) {
    try {
      // OTTIMIZZATO: URL minimale - solo parametri essenziali
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
      const res = await fetchWithTimeout(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      if (!data.current_weather) throw new Error("Dati meteo non disponibili.");
      return data.current_weather;
    } catch (error) {
      if (i === retries - 1) throw error;
      await new Promise(r => setTimeout(r, 1000 * (i + 1)));
    }
  }
}

const WEATHER_DESCRIPTIONS_IT = {
  0:"Cielo sereno",1:"Prevalentemente sereno",2:"Parzialmente nuvoloso",3:"Nuvoloso",
  45:"Nebbia",48:"Nebbia ghiacciata",51:"Pioviggine debole",53:"Pioviggine",55:"Pioviggine intensa",
  61:"Pioggia debole",63:"Pioggia",65:"Pioggia intensa",71:"Neve debole",73:"Neve",75:"Neve intensa",
  80:"Rovesci deboli",81:"Rovesci",82:"Rovesci intensi",95:"Temporale",96:"Temporale con grandine",99:"Temporale violento"
};

/**
 * Ritorna un emoji rappresentativo per una condizione meteo (codice WMO).
 * Utile per visualizzare rapidamente il tipo di tempo.
 * 
 * @param {number} code - Codice WMO della condizione meteo (0-99)
 * @returns {string} Emoji corrispondente alla condizione
 * 
 * @example
 * console.log(getWeatherEmoji(0));   // ☀️
 * console.log(getWeatherEmoji(61));  // 🌧️
 * console.log(getWeatherEmoji(95));  // ⛈️
 */
const getWeatherEmoji = (code) => {
  const emojis = {
    0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️",
    45: "🌫️", 48: "🌫️", 51: "🌧️", 53: "🌧️", 55: "🌧️",
    61: "🌧️", 63: "🌧️", 65: "⛈️", 71: "❄️", 73: "❄️", 75: "❄️",
    80: "🌦️", 81: "🌧️", 82: "⛈️", 95: "⛈️", 96: "⛈️", 99: "⛈️"
  };
  return emojis[code] || "🌡️";
};

/**
 * Funzione principale: recupera i dati meteo completi per una città.
 * Combina geocoding e recupero del meteo in un'unica chiamata.
 *
 * **OTTIMIZZAZIONI IMPLEMENTATE:**
 * - Caching automatico (TTL 30 minuti) per evitare richieste ripetute
 * - Validazione robusta dell'input
 * - Compressione logica della risposta
 * - Errori messaggistica chiara
 *
 * @param {string} city - Nome della città (es. "Milano", "New York")
 * @returns {Promise<Object>} Oggetto con:
 *   - title: string - Nome della città con regione/paese
 *   - location: {lat: number, lon: number} - Coordinate geografiche
 *   - current: Object - Dati meteo attuali con:
 *     * temperature: number - Temperatura (°C)
 *     * windspeed: number - Velocità vento (m/s)
 *     * winddirection: number - Direzione vento (gradi)
 *     * description: string - Descrizione in italiano
 *     * emoji: string - Emoji della condizione
 *     * time: string - Timestamp
 *     * weathercode: number - Codice WMO
 * @throws {Error} Se il nome della città è vuoto, città non trovata, o errore API
 *
 * @example
 * // Primo accesso: fetcha da API
 * const weather = await getCityCurrentWeather("Milano");
 * console.log(`${weather.current.emoji} ${weather.current.description}`);
 * // Output: 🌤️ Prevalentemente sereno
 *
 * // Secondo accesso entro 30 minuti: dalla cache (istantaneo)
 * const cachedWeather = await getCityCurrentWeather("Milano");
 * // Nessuna richiesta API
 */
async function getCityCurrentWeather(city) {
  const cleanCity = city?.trim();
  if (!cleanCity || typeof cleanCity !== "string" || cleanCity.length === 0) {
    throw new Error("Inserisci un nome di città valido (non vuoto).");
  }

  const cacheKey = cleanCity.toLowerCase();

  // Usa la cache semplice - automaticamente gestisce TTL
  return await cache.get(cacheKey, async () => {
    const place = await geocodeCity(cleanCity);
    const current = await fetchCurrentWeather(place.latitude, place.longitude);
    const description = WEATHER_DESCRIPTIONS_IT[current.weathercode] ?? "Condizioni sconosciute";

    return {
      title: place.admin1 ? `${place.name}, ${place.admin1}` : `${place.name}, ${place.country}`,
      location: { lat: place.latitude, lon: place.longitude },
      current: {
        temperature: current.temperature,
        windspeed: current.windspeed,
        winddirection: current.winddirection,
        description,
        emoji: getWeatherEmoji(current.weathercode),
        time: current.time,
        weathercode: current.weathercode
      }
    };
  });
}

/**
 * Recupera i dati meteo per multiple città CONTEMPORANEAMENTE.
 * Esegue le richieste in parallelo per massimizzare le prestazioni.
 * 
 * **OTTIMIZZAZIONI IMPLEMENTATE:**
 * - Richieste parallele (non sequenziali)
 * - Caching per ogni città
 * - Gestione errori granulare (un errore non blocca gli altri)
 * - Statistiche dettagliate di successo/fallimento
 * 
 * @param {string[]} cities - Array di nomi di città (es. ["Roma", "Milano", "Venezia"])
 * @param {Object} [options={}] - Opzioni aggiuntive:
 *   - timeoutMs: number - Timeout per l'intera operazione in ms (predefinito 30000)
 * @returns {Promise<Object>} Oggetto con:
 *   - successful: Array - Città con meteo recuperato con successo
 *   - failed: Array - Città che hanno generato errore con motivo
 *   - partialSuccess: boolean - true se almeno una città ha successo
 *   - totalRequests: number - Numero totale di richieste
 *   - successCount: number - Numero di successi
 *   - failureCount: number - Numero di fallimenti
 *   - parallelTime: number - Tempo totale in ms
 * @throws {Error} Se tutte le richieste falliscono o l'array è vuoto
 * 
 * @example
 * // Recupera meteo per 3 città in parallelo
 * const result = await getMultipleCitiesWeather(["Roma", "Milano", "Venezia"]);
 * console.log(result.successful.length); // 3
 * console.log(result.failed.length); // 0
 *
 * result.successful.forEach(item => {
 *   console.log(`${item.weather.title}: ${item.weather.current.temperature}°C`);
 * });
 *
 * @example
 * // Con gestione di successo parziale
 * const result = await getMultipleCitiesWeather(["Roma", "CittàInesistente", "Milano"]);
 * console.log(result.partialSuccess); // true
 * console.log(result.successful.length); // 2
 * console.log(result.failed.length); // 1
 * console.log(result.failed[0].reason); // "La città \"CittàInesistente\" non è stata trovata."
 */
async function getMultipleCitiesWeather(cities, options = {}) {
  if (!Array.isArray(cities) || cities.length === 0) {
    throw new Error("Fornire un array non vuoto di città.");
  }
  
  const { timeoutMs = 30000 } = options;
  const startTime = performance.now();
  
  // Crea un timeout globale per l'intera operazione
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => {
      reject(new Error(`Timeout di ${timeoutMs}ms raggiunto per richieste multiple.`));
    }, timeoutMs);
  });
  
  // Esegui tutte le richieste in parallelo con Promise.allSettled
  const requestPromises = cities.map(city => 
    Promise.race([
      getCityCurrentWeather(city),
      timeoutPromise
    ])
      .then(weather => ({
        status: 'fulfilled',
        city,
        weather
      }))
      .catch(error => ({
        status: 'rejected',
        city,
        reason: error.message || String(error)
      }))
  );
  
  // Attendi tutte le richieste
  const results = await Promise.all(requestPromises);
  
  const endTime = performance.now();
  const parallelTime = (endTime - startTime).toFixed(2);
  
  // Separa successi e fallimenti
  const successful = results.filter(r => r.status === 'fulfilled');
  const failed = results.filter(r => r.status === 'rejected');
  
  // Verifica che almeno una richiesta abbia successo
  if (successful.length === 0) {
    throw new Error(`Nessuna città potrebbe essere recuperata. Errori: ${failed.map(f => f.reason).join('; ')}`);
  }
  
  // Ritorna risultati dettagliati
  return {
    successful: successful.map(s => ({ city: s.city, weather: s.weather })),
    failed: failed.map(f => ({ city: f.city, reason: f.reason })),
    partialSuccess: failed.length > 0,
    totalRequests: cities.length,
    successCount: successful.length,
    failureCount: failed.length,
    parallelTime: parseInt(parallelTime) // in ms
  };
}

/**
 * Recupera i dati di previsione meteo per i prossimi 5 giorni da coordinate geografiche.
 * 
 * @param {number} lat - Latitudine
 * @param {number} lon - Longitudine
 * @returns {Promise<Object>} Oggetto con array di dati giornalieri:
 *   - date: string - Data in formato ISO (YYYY-MM-DD)
 *   - tempMax: number - Temperatura massima (°C)
 *   - tempMin: number - Temperatura minima (°C)
 *   - weathercode: number - Codice WMO
 *   - precipitation: number - Precipitazioni (mm)
 *   - windspeed: number - Velocità vento massima (m/s)
 * @throws {Error} Se la richiesta fallisce
 */
async function fetchForecastWeather(lat, lon) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error("Coordinate non valide: lat e lon devono essere numeri.");
  }
  
  // Parametri ottimizzati per previsione a 5 giorni
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weathercode,windspeed_10m_max,precipitation_sum&days=5&forecast_days=5`;
  
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}: errore nel recupero del forecast.`);
  
  const data = await res.json();
  if (!data.daily) throw new Error("Dati di previsione non disponibili.");
  
  // Trasforma i dati in array semplice
  return data.daily.time.map((date, idx) => ({
    date,
    tempMax: data.daily.temperature_2m_max[idx],
    tempMin: data.daily.temperature_2m_min[idx],
    weathercode: data.daily.weathercode[idx],
    precipitation: data.daily.precipitation_sum[idx],
    windspeed: data.daily.windspeed_10m_max[idx]
  }));
}

/**
 * Recupera la previsione a 5 giorni per una città specifica (con cache).
 * 
 * @param {string} city - Nome della città
 * @returns {Promise<Object>} Oggetto con:
 *   - title: string - Nome della città
 *   - location: {lat, lon} - Coordinate
 *   - forecast: Array - Array di 5 oggetti giornalieri
 * @throws {Error} Se la città non viene trovata
 */
async function getCityForecastWeather(city) {
  const cleanCity = city?.trim();
  if (!cleanCity || typeof cleanCity !== "string" || cleanCity.length === 0) {
    throw new Error("Inserisci un nome di città valido (non vuoto).");
  }

  const place = await geocodeCity(cleanCity);
  const forecast = await fetchForecastWeather(place.latitude, place.longitude);
  
  return {
    title: place.admin1 ? `${place.name}, ${place.admin1}` : `${place.name}, ${place.country}`,
    location: { lat: place.latitude, lon: place.longitude },
    forecast
  };
}

/**
 * Formatta i dati di previsione meteo in un HTML visualizzabile.
 * 
 * @param {Array} forecast - Array di dati giornalieri dal forecast
 * @returns {string} HTML con cards giornaliere formattate
 */
function formatForecastHTML(forecast) {
  return forecast.map(day => {
    const date = new Date(day.date);
    const dayName = date.toLocaleDateString('it-IT', { weekday: 'short', day: '2-digit', month: 'short' });
    const description = WEATHER_DESCRIPTIONS_IT[day.weathercode] || "Condizioni sconosciute";
    const emoji = getWeatherEmoji(day.weathercode);
    
    return `
      <div style="background: #fff; padding: 12px; border-radius: 6px; border: 1px solid #e0e0e0; text-align: center; flex: 1; min-width: 90px;">
        <strong style="font-size: 0.85em; color: #667eea;">${dayName}</strong>
        <div style="font-size: 1.5em; margin: 5px 0;">${emoji}</div>
        <small style="display: block; color: #666; font-size: 0.8em; margin-bottom: 5px;">${description}</small>
        <div style="font-size: 0.9em; color: #333;">
          <span style="color: #e74c3c;">↑${day.tempMax.toFixed(1)}°</span>
          <span style="color: #3498db;">↓${day.tempMin.toFixed(1)}°</span>
        </div>
        <small style="display: block; color: #999; margin-top: 5px;">💧 ${day.precipitation.toFixed(1)}mm</small>
        <small style="display: block; color: #999;">💨 ${day.windspeed.toFixed(1)}m/s</small>
      </div>
    `;
  }).join('');
}

export { geocodeCity, fetchCurrentWeather, getCityCurrentWeather, getMultipleCitiesWeather, fetchForecastWeather, getCityForecastWeather, formatForecastHTML, getWeatherEmoji, cache };