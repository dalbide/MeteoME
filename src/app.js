import { formatTempC, formatWind, formatDeg, showError, hideError, convertToFahrenheit } from './utils.js';
import { getMultipleCitiesWeather, getCityForecastWeather, formatForecastHTML } from './api.js';

console.log('✓ app.js caricato - funzioni importate');

// ============================================
// THEME TOGGLE (Dark/Light Mode)
// ============================================
function initThemeToggle() {
  const themeToggle = document.getElementById('themeToggle');
  if (!themeToggle) return;

  const STORAGE_KEY = 'weatherAppTheme';
  
  /**
   * Rileva il tema preferito dal sistema o dal localStorage
   */
  function getPreferredTheme() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;

    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  /**
   * Applica il tema al documento, a variabili CSS e al pulsante.
   */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    const html = document.documentElement;

    html.dataset.theme = theme;
    html.style.colorScheme = theme;

    // Icona e testo indicano lo stato attuale:
    // - light mode = sole
    // - dark mode = luna
    themeToggle.textContent = isDark ? '🌙' : '☀️';
    themeToggle.setAttribute('aria-label', isDark ? 'Modalità notte attiva' : 'Modalità giorno attiva');

    localStorage.setItem(STORAGE_KEY, theme);

    console.log(`✓ Tema cambiato a ${theme} mode`);
  }

  /**
   * Toggle tra dark e light mode
   */
  function toggleTheme() {
    const currentTheme = getPreferredTheme();
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  }

  // Applica il tema iniziale
  const initialTheme = getPreferredTheme();
  applyTheme(initialTheme);

  // Listener per il pulsante
  themeToggle.addEventListener('click', () => {
    const newTheme = getPreferredTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  });

  // Listener per i cambiamenti di preferenza di sistema
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      // Se non c'è una preferenza salvata, segui il sistema
      if (!localStorage.getItem(STORAGE_KEY)) {
        applyTheme(e.matches ? 'dark' : 'light');
      }
    });
  }
}

// Inizializza il toggle del tema quando il DOM è pronto
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initThemeToggle);
} else {
  initThemeToggle();
}

let form;
let cityInput;
let resultSection;
let locationEl;
let currentEl;
let unitToggleEl;
let clearAllBtn;

const STORAGE_KEY_FAVORITES = 'weatherAppFavorites';
const STORAGE_KEY_ORDER = 'weatherAppOrder';
const STORAGE_KEY_FILTER = 'weatherAppFilter';

function loadSavedFilter() {
  const value = localStorage.getItem(STORAGE_KEY_FILTER);
  if (value === 'all' || value === 'fav' || value === 'notfav') return value;
  return 'all';
}

function saveFilter(value) {
  localStorage.setItem(STORAGE_KEY_FILTER, value);
}

let currentFilterMode = loadSavedFilter();

function loadSavedFavorites() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_FAVORITES) || '[]');
  } catch {
    return [];
  }
}

function saveFavoriteCities() {
  localStorage.setItem(STORAGE_KEY_FAVORITES, JSON.stringify(displayedCities.filter(c => c.favorite).map(c => c.city)));
}

function loadSavedOrder() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_ORDER) || '[]');
  } catch {
    return [];
  }
}

function saveDisplayedOrder() {
  localStorage.setItem(STORAGE_KEY_ORDER, JSON.stringify(displayedCities.map(c => c.city)));
}

function isCityFavorite(city) {
  return displayedCities.some(c => c.city === city && c.favorite);
}

function toggleFavorite(city) {
  const idx = displayedCities.findIndex(c => c.city === city);
  if (idx === -1) return;
  displayedCities[idx].favorite = !displayedCities[idx].favorite;
  saveFavoriteCities();
  renderMultipleResults(__latestResults);
  updateFilterUI();
}

function reorderCities(fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
  const [moved] = displayedCities.splice(fromIndex, 1);
  displayedCities.splice(toIndex, 0, moved);
  if (__latestResults && __latestResults.successful) {
    __latestResults.successful = displayedCities.map(item => ({ city: item.city, weather: item.weather }));
    __latestResults.totalRequests = displayedCities.length;
    __latestResults.successCount = displayedCities.length;
  }
  saveDisplayedOrder();
  renderMultipleResults(__latestResults);
}

async function restoreSavedState() {
  const savedOrder = loadSavedOrder();
  const favorites = loadSavedFavorites();

  // Unisci salvataggi in ordine, mantenendo unici
  const initialCities = Array.from(new Set([
    ...savedOrder,
    ...favorites
  ]));

  if (initialCities.length === 0) return;

  try {
    const result = await getMultipleCitiesWeather(initialCities);
    displayedCities = result.successful.map(item => ({
      city: item.city,
      weather: item.weather,
      favorite: favorites.includes(item.city)
    }));

    const combinedResult = {
      successful: displayedCities,
      failed: result.failed,
      partialSuccess: result.failed.length > 0,
      totalRequests: displayedCities.length + result.failed.length,
      successCount: displayedCities.length,
      failureCount: result.failed.length,
      parallelTime: result.parallelTime
    };

    __latestResults = combinedResult;
    renderMultipleResults(combinedResult);
    resultSection.classList.remove('hidden');
    saveDisplayedOrder();
  } catch (err) {
    console.error('Errore nel ripristino stato salvato:', err);
  }
}

let filterModeBtn;
let filterStatus;

function updateFilterUI() {
  if (!filterModeBtn || !filterStatus) return;

  if (currentFilterMode === 'all') {
    filterModeBtn.textContent = '🌐 Tutte';
    filterStatus.textContent = 'Mostra: tutte';
    filterModeBtn.setAttribute('aria-label', 'Mostra tutte le città');
  } else if (currentFilterMode === 'fav') {
    filterModeBtn.textContent = '❤️ Preferite';
    filterStatus.textContent = 'Mostra: preferite';
    filterModeBtn.setAttribute('aria-label', 'Mostra solo preferite');
  } else {
    filterModeBtn.textContent = '🤍 Non preferite';
    filterStatus.textContent = 'Mostra: non preferite';
    filterModeBtn.setAttribute('aria-label', 'Mostra solo non preferite');
  }
}

function setupDomRefs() {
  form = document.getElementById('searchForm');
  cityInput = document.getElementById('cityInput');
  resultSection = document.getElementById('result');
  locationEl = document.getElementById('location');
  currentEl = document.getElementById('current');
  unitToggleEl = document.getElementById('unitToggle');
  clearAllBtn = document.getElementById('clearAllBtn');
  filterModeBtn = document.getElementById('filterModeBtn');
  filterStatus = document.getElementById('filterStatus');

  updateFilterUI();

  console.log('✓ Elementi DOM selezionati:', { form, cityInput, resultSection });
}

let currentUnit = "c";
let displayedCities = []; // Stato globale delle città visualizzate
let __latestResults = null; // Risultati correnti per il toggle unità
let __latestCurrent = null; // Ultimo singolo meteo renderizzato (per unit toggle in test)
let __errorTimeoutId = null; // Timeout per nascondere errori temporanei

function attachEventListeners() {
  if (cityInput) {
    cityInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (form?.requestSubmit) {
          form.requestSubmit();
        } else if (form) {
          form.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      }
    });
  }

  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = cityInput.value.trim();
      console.log('Form submit - Input:', input);

      if (!input) {
        console.log('⚠ Input vuoto, ritorno');
        return;
      }

      // Dividi per virgola e pulisci
      const newCities = input.split(',').map(c => c.trim()).filter(c => c.length > 0);
      console.log('Nuove città da cercare:', newCities);

      if (newCities.length === 0) {
        showError('Inserisci almeno una città valida.');
        return;
      }

      // Filtra città già visualizzate (case insensitive, confronta solo il nome principale)
      const existingCityNames = displayedCities.map(item => {
        const title = item.weather.title.toLowerCase();
        return title.split(',')[0].trim(); // Prendi solo la parte prima della virgola
      });
      const citiesToFetch = newCities.filter(city =>
        !existingCityNames.includes(city.toLowerCase())
      );

      if (citiesToFetch.length === 0) {
        showTransientError('Tutte queste città sono già visualizzate.', 5000);
        return;
      }

      hideError();
      resultSection.classList.add('hidden');
      currentEl.innerHTML = '<div style="text-align: center; padding: 20px;">⏳ Caricamento dati per ' + citiesToFetch.length + ' nuove città...</div>';
      console.log('Cerco', citiesToFetch.length, 'nuove città');

      try {
        console.log('Chiamando getMultipleCitiesWeather...');
        const result = await getMultipleCitiesWeather(citiesToFetch);
        console.log('✓ Risultati ricevuti:', result);

        // Aggiungi le nuove città riuscite a quelle esistenti e marca preferiti
        const favorites = loadSavedFavorites();
        displayedCities = [...displayedCities, ...result.successful.map(item => ({
          city: item.city,
          weather: item.weather,
          favorite: favorites.includes(item.city)
        }))];

        // Crea un oggetto risultato combinato
        const combinedResult = {
          successful: displayedCities,
          failed: result.failed,
          partialSuccess: result.failed.length > 0,
          totalRequests: displayedCities.length + result.failed.length,
          successCount: displayedCities.length,
          failureCount: result.failed.length,
          parallelTime: result.parallelTime
        };

        __latestResults = combinedResult;
        renderMultipleResults(combinedResult);
        resultSection.classList.remove('hidden');

        // Pulisci l'input dopo il successo
        cityInput.value = '';

        console.log('✓ Città aggiunte, totale visualizzate:', displayedCities.length);
      } catch (err) {
        console.error('✗ Errore:', err);
        currentEl.innerHTML = '';
        showError(err.message || 'Errore imprevisto.');
        // Se ci sono ancora città visualizzate, mostrali comunque anche in caso di errore
        if (displayedCities.length > 0) {
          resultSection.classList.remove('hidden');
          renderMultipleResults(__latestResults);
        }
      }
    });
  }

  if (unitToggleEl) {
    unitToggleEl.addEventListener('change', (e) => {
      if (e.target.name === 'unit') {
        currentUnit = e.target.value; // "c" | "f"
        if (displayedCities.length > 0) {
          renderMultipleResults(__latestResults);
        } else if (__latestCurrent) {
          renderCurrent(__latestCurrent);
        }
      }
    });
  }

  if (filterModeBtn) {
    filterModeBtn.addEventListener('click', () => {
      const modes = ['all', 'fav', 'notfav'];
      const idx = modes.indexOf(currentFilterMode);
      currentFilterMode = modes[(idx + 1) % modes.length];
      saveFilter(currentFilterMode);
      updateFilterUI();
      renderMultipleResults(__latestResults);
    });
  }

  if (clearAllBtn) {
    clearAllBtn.addEventListener('click', () => {
      displayedCities = [];
      localStorage.removeItem(STORAGE_KEY_ORDER);
      localStorage.removeItem(STORAGE_KEY_FAVORITES);
      const emptyResult = {
        successful: [],
        failed: [],
        partialSuccess: false,
        totalRequests: 0,
        successCount: 0,
        failureCount: 0,
        parallelTime: 0
      };
      __latestResults = emptyResult;
      renderMultipleResults(emptyResult);
      resultSection.classList.add('hidden');
      console.log('Tutte le città rimosse');
    });
  }
}

function renderCurrent(weather) {
  const targetCurrent = currentEl || document.getElementById('current');
  if (!targetCurrent || !weather) return;

  __latestCurrent = weather;

  const tempHTML = currentUnit === "c"
    ? formatTempC(weather.temperature)
    : (convertToFahrenheit(weather.temperature).result?.formatted ?? "N/D");

  targetCurrent.textContent = `${tempHTML} - ${weather.description} - Vento ${formatWind(weather.windspeed)} (${formatDeg(weather.winddirection)}) - ${weather.time}`;
}


function renderMultipleResults(result) {
  const targetCurrent = currentEl || document.getElementById('current');
  const targetLocation = locationEl || document.getElementById('location');

  if (!result || !result.successful || result.successful.length === 0) {
    if (targetLocation) targetLocation.textContent = 'Nessuna città visualizzata';

    if (result && result.failed && result.failed.length > 0) {
      const failedList = result.failed.map(f => `<li>${f.city}: ${f.reason}</li>`).join('');
      if (targetCurrent) targetCurrent.innerHTML = `
        <div style="text-align: center; padding: 24px; color: #666;">
          <p>Nessun meteo disponibile per le città richieste.</p>
          <p>Verifica i nomi o riprova più tardi.</p>
          <ul style="margin: 10px auto; max-width: 500px; text-align: left;">${failedList}</ul>
        </div>
      `;
      return;
    }

    if (targetCurrent) targetCurrent.innerHTML = '<div style="text-align: center; padding: 40px; color: #666;">Nessuna città visualizzata. Inserisci una città per iniziare.</div>';
    return;
  }

  // Aggiorna il titolo
  // Controlla filtro (all, fav, notfav)
  let filteredCities = result.successful;
  if (currentFilterMode === 'fav') {
    filteredCities = filteredCities.filter(item => item.favorite);
  } else if (currentFilterMode === 'notfav') {
    filteredCities = filteredCities.filter(item => !item.favorite);
  }

  const totalCities = filteredCities.length;
  if (targetLocation) targetLocation.textContent = `Meteo per ${totalCities} città`; 

  // Mantieni indici originali per operazioni su array completo
  const withIndex = filteredCities.map((item, idx) => ({
    wrapperIndex: idx,
    originalIndex: displayedCities.findIndex(d => d.city === item.city),
    item
  }));

  const citiesHTML = withIndex.map(({item, originalIndex}) => {
    const weather = item.weather;
    const current = weather.current;

    let tempHTML = currentUnit === "c"
      ? formatTempC(current.temperature)
      : (convertToFahrenheit(current.temperature).result?.formatted ?? "N/D");

    const isFav = displayedCities[originalIndex]?.favorite || false;
    const favIcon = isFav ? '❤️' : '🤍';
    const favLabel = isFav ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti';

    return `
      <div class="city-card" data-city-index="${originalIndex}" draggable="true" style="position: relative; padding: 20px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid #667eea; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
        <button class="fav-btn" data-city-name="${item.city}" aria-label="${favLabel}" style="position: absolute; top: 10px; right: 48px; background: transparent; border: none; font-size: 18px;">${favIcon}</button>
        <button class="close-btn" data-city-index="${originalIndex}" style="position: absolute; top: 10px; right: 10px; background: #ff4757; color: white; border: none; border-radius: 50%; width: 24px; height: 24px; cursor: pointer; font-size: 14px; line-height: 1; display: flex; align-items: center; justify-content: center;">×</button>
        <h3 style="margin: 0 0 15px 0; font-size: 1.2em; padding-right: 30px;">${current.emoji} ${weather.title}</h3>
        <div class="city-info-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-size: 0.95em; align-items: start; grid-auto-rows: auto;">
          <div class="city-info-item"><strong>Temperatura:</strong> ${tempHTML}</div>
          <div class="city-info-item"><strong>Condizioni:</strong> ${current.description}</div>
          <div class="city-info-item"><strong>Vento:</strong> ${formatWind(current.windspeed)}</div>
          <div class="city-info-item"><strong>Direzione:</strong> ${formatDeg(current.winddirection)}</div>
        </div>
        <small style="color: #999; margin-top: 10px; display: block;">Aggiornato: ${current.time}</small>
        
        <!-- Sezione Forecast (collapsible) -->
        <button class="toggle-forecast-btn" data-city-index="${originalIndex}" data-city-name="${item.city}" style="margin-top: 15px; padding: 8px 12px; background: #667eea; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.9em; width: 100%;">📅 Previsione 5 giorni</button>
        <div class="forecast-container" data-city-index="${originalIndex}" style="display: none; margin-top: 15px; padding-top: 15px; border-top: 1px solid #ddd;">
          <div class="forecast-loading" style="text-align: center; color: #999;">⏳ Caricamento forecast...</div>
        </div>
      </div>
    `;
  }).join('');

  // Mostra anche gli errori se ci sono
  let errorsHTML = '';
  if (result.failed && result.failed.length > 0) {
    errorsHTML = `
      <div class="error" style="margin-top: 15px;">
        <strong>Città non trovate nell'ultima ricerca:</strong>
        <ul style="margin: 5px 0 0 20px;">
          ${result.failed.map(fail => `<li>${fail.city}: ${fail.reason}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  if (targetCurrent) targetCurrent.innerHTML = citiesHTML + errorsHTML;

  // Aggiungi event listeners per i pulsanti di chiusura
  document.querySelectorAll('.close-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cityIndex = parseInt(btn.dataset.cityIndex);
      removeCity(cityIndex);
    });
  });

  // Aggiungi event listeners per i pulsanti preferiti
  document.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const cityName = btn.dataset.cityName;
      toggleFavorite(cityName);
    });
  });

  // Aggiungi event listeners per drag and drop sulle card
  document.querySelectorAll('.city-card').forEach(card => {
    const index = parseInt(card.dataset.cityIndex);

    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', index.toString());
      card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
      card.classList.remove('dragging');
    });

    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      card.classList.add('drag-over');
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const sourceIndex = Number(e.dataTransfer.getData('text/plain'));
      const targetIndex = index;
      if (!Number.isNaN(sourceIndex) && targetIndex !== sourceIndex) {
        reorderCities(sourceIndex, targetIndex);
      }
    });
  });

  // Aggiungi event listeners per i pulsanti di toggle forecast
  document.querySelectorAll('.toggle-forecast-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const cityIndex = parseInt(btn.dataset.cityIndex);
      const cityName = btn.dataset.cityName;
      const card = btn.closest('.city-card');
      const forecastContainer = card.querySelector('.forecast-container');
      
      if (!forecastContainer) return;
      
      // Toggle visibilità
      const isShown = forecastContainer.style.display !== 'none';
      if (isShown) {
        forecastContainer.style.display = 'none';
        btn.textContent = '📅 Previsione 5 giorni';
        return;
      }
      
      // Se il forecast è già stato caricato, mostralo soltanto
      if (forecastContainer.dataset.loaded === 'true') {
        forecastContainer.style.display = 'block';
        btn.textContent = '📅 Nascondi previsione';
        return;
      }
      
      // Altrimenti carica il forecast
      try {
        btn.disabled = true;
        btn.textContent = '⏳ Caricamento...';
        
        const forecastData = await getCityForecastWeather(cityName);
        const forecastHTML = formatForecastHTML(forecastData.forecast);
        
        forecastContainer.innerHTML = `
          <div style="display: flex; gap: 10px; overflow-x: auto; padding-bottom: 10px;">
            ${forecastHTML}
          </div>
        `;
        forecastContainer.dataset.loaded = 'true';
        forecastContainer.style.display = 'block';
        btn.disabled = false;
        btn.textContent = '📅 Nascondi previsione';
      } catch (err) {
        console.error('Errore nel caricamento del forecast:', err);
        forecastContainer.innerHTML = `<div style="color: #e74c3c; padding: 10px;">Errore: ${err.message}</div>`;
        btn.disabled = false;
        btn.textContent = '📅 Previsione 5 giorni (errore)';
      }
    });
  });
}

function removeCity(index) {
  console.log('Rimuovo città indice:', index);
  displayedCities.splice(index, 1);

  saveFavoriteCities();
  saveDisplayedOrder();

  // Ricrea l'oggetto risultato aggiornato
  const updatedResult = {
    successful: displayedCities,
    failed: [],
    partialSuccess: false,
    totalRequests: displayedCities.length,
    successCount: displayedCities.length,
    failureCount: 0,
    parallelTime: 0
  };

  __latestResults = updatedResult;
  renderMultipleResults(updatedResult);
  updateFilterUI();

  console.log('Città rimaste:', displayedCities.length);
}

function clearErrorTimeout() {
  if (__errorTimeoutId) {
    clearTimeout(__errorTimeoutId);
    __errorTimeoutId = null;
  }
}

function showTransientError(message, duration = 5000) {
  clearErrorTimeout();
  showError(message);
  __errorTimeoutId = setTimeout(() => {
    hideError();
    __errorTimeoutId = null;
  }, duration);
}

async function initApp(){
  setupDomRefs();
  attachEventListeners();
  await restoreSavedState();
  return true;
}

// Avvia automaticamente in ambiente browser (script posizionato in fondo)
if (typeof window !== 'undefined') {
  initApp();
}

// Export per test DOM (facoltativo ma utile)
export { renderCurrent, renderMultipleResults, initApp };