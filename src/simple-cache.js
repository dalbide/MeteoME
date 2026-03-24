/**
 * Cache semplice con TTL (Time To Live)
 * Memorizza risultati di API per evitare chiamate ripetute.
 *
 * @example
 * // Crea cache con 30 minuti di TTL
 * const cache = createCache(30 * 60 * 1000);
 *
 * // Usa la cache
 * const dati = await cache.get('chiave', async () => {
 *   return await fetch('/api/dati').then(r => r.json());
 * });
 */

export function createCache(ttlMs = 30 * 60 * 1000) {
  const cache = new Map();

  return {
    /**
     * Recupera dalla cache o fetcha se scaduto/mancante
     */
    async get(key, fetchFn) {
      // Controlla se è in cache e non scaduto
      if (cache.has(key)) {
        const { data, timestamp } = cache.get(key);
        const age = Date.now() - timestamp;

        if (age < ttlMs) {
          console.log(`✓ Cache HIT: ${key}`);
          return data;
        }
      }

      // Cache miss - fetcha i dati
      console.log(`🔄 Cache MISS: ${key}`);
      const data = await fetchFn();
      cache.set(key, { data, timestamp: Date.now() });
      return data;
    },

    /**
     * Memorizza manualmente un valore
     */
    set(key, data) {
      cache.set(key, { data, timestamp: Date.now() });
    },

    /**
     * Verifica se una chiave è in cache
     */
    has(key) {
      if (!cache.has(key)) return false;
      const { timestamp } = cache.get(key);
      return (Date.now() - timestamp) < ttlMs;
    },

    /**
     * Svuota la cache
     */
    clear() {
      cache.clear();
    },

    /**
     * Numero di elementi in cache
     */
    size() {
      return cache.size;
    }
  };
}

/**
 * Versione ancora più semplice: funzione wrapper
 *
 * @example
 * const getWeather = cacheWrapper(async (city) => {
 *   return await fetch(`/api/weather/${city}`).then(r => r.json());
 * }, 30 * 60 * 1000);
 *
 * const weather = await getWeather('roma'); // Prima volta fetcha
 * const weather2 = await getWeather('roma'); // Seconda volta dalla cache
 */
export function cacheWrapper(fetchFn, ttlMs = 30 * 60 * 1000) {
  const cache = new Map();

  return async (...args) => {
    const key = JSON.stringify(args);

    if (cache.has(key)) {
      const { data, timestamp } = cache.get(key);
      if ((Date.now() - timestamp) < ttlMs) {
        return data;
      }
    }

    const data = await fetchFn(...args);
    cache.set(key, { data, timestamp: Date.now() });
    return data;
  };
}
