# 🌍 Weather App

Un'applicazione web moderna per consultare il meteo in tempo reale e le previsioni a 5 giorni di qualsiasi città.

**Demo:** Esegui `npm start` e apri http://localhost:3000

---

## ✨ Cosa puoi fare

### Funzioni base
- 🔍 **Cerca città** - inserisci uno o più nomi (es. "Tokyo, Milano")
- 📊 **Dati meteo** - temperatura, vento, condizioni del cielo  
- 📅 **Previsioni** - forecast dettagliato 5 giorni per ogni città
- 📱 **Tema** - passa da light mode a dark mode con un click

### Funzioni avanzate
- ❤️ **Favoriti** - marca le tue città preferite
- 🔤 **Filtri** - mostra tutte / solo preferite / solo altre
- ↔️ **Ordine** - trascina e riordina le città come vuoi  
- 🔄 **Ricorda tutto** - tema, ordine, favoriti salvati automaticamente

---

## 🚀 Quick Start

```bash
npm install
npm start
```

Poi apri il browser su **http://localhost:3000**

---

## 🖼️ Come usarla (in 5 step)

1. **Digita una città** (es. "Tokyo")
2. **Premi Enter** o clicca "Ottieni meteo"
3. **Vedi i dati** - temp, vento, descrizione
4. **Aggiungi altre città** - separale con virgole
5. **Personalizza** - usa filtri, favoriti, drag-drop, tema

---

## 🛠️ Tech Stack

- **Frontend:** HTML + CSS (Grid, Flexbox, temi scuri/chiari)
- **JavaScript:** async/await, localStorage, Drag & Drop
- **Backend:** Node.js (server semplice)
- **API Meteo:** [Open-Meteo](https://open-meteo.com/) - gratuito, senza chiave
- **Testing:** Jest + @testing-library

---

## 📁 Struttura file

```
weather-app/
├── src/
│   ├── app.js              ← Logica principale
│   ├── api.js              ← Funzioni API
│   ├── utils.js            ← Funzioni helper
│   └── simple-cache.js     ← Cache
├── styles/main.css         ← Tutto il design
├── index.html              ← Interfaccia
├── server.js               ← Server locale
├── tests/                  ← Test automatici
└── package.json            ← Dipendenze
```

---

## 🎮 Funzioni dettagliate

### Ricerca
- Inserisci uno o più nomi di città (separati da virgola)
- L'app ti mostra i dati o l'errore

### Tema
- Clicca il sole ☀️ / luna 🌙 in alto
- Si salva automaticamente

### Favoriti
- Clicca il cuore vuoto 🤍 su una città → diventa ❤️
- I favoriti si salvano automaticamente

### Filtri
- Clicca il bottone filtro in alto per ciclare:
  - 🌐 **Tutte** - mostra tutte le città
  - ❤️ **Preferite** - solo i tuoi preferiti
  - 🤍 **Non preferite** - solo le altre

### Riordino
- Trascina una città verso un'altra posizione
- L'ordine si salva automaticamente

### Previsioni 5 giorni
- Clicca 📅 **Previsione 5 giorni** sotto ogni città
- Si espande e mostra il forecast giorno per giorno

### Cancella tutto
- Clicca **Cancella tutto** per rimuovere tutte le città

---

## ✅ Checklist feature

- [x] Ricerca città
- [x] Visualizzazione meteo (temp, vento, cielo)
- [x] Previsioni 5 giorni (expandibile)
- [x] Conversione unità (°C ↔ °F)
- [x] Tema light/dark (con salvataggio)
- [x] Favoriti (con ❤️ e salvataggio)
- [x] Filtri (tutte/preferite/non preferite)
- [x] Drag & drop (riordina città)
- [x] Persistenza localStorage (tutto si salva)
- [x] Gestione errori (città non trovata, API down)
- [x] Responsivo (mobile-friendly)

---

## 🧪 Test

```bash
npm test                    # Esegui test
npm test -- --coverage      # Con coverage report
npm test -- --watch         # Modalità watch
```

---

## 📄 File importanti

- **PRESENTATION.md** - Presentazione 3-5 minuti
- **SCRIPT-VIDEO-3MIN.md** - Script per video di presentazione
- **LICENSE** - Licenza MIT
- **THIRD-PARTY-LICENSES.txt** - Crediti Open-Meteo

---

## 🔮 Futuro (roadmap)

- [ ] Icone meteo animate (sole, nuvole, pioggia, neve)
- [ ] Cronologia ultime 10 ricerche
- [ ] Ricerca con geolocalizzazione
- [ ] Notifiche per allerte meteo
- [ ] Service Worker (funziona offline)
- [ ] PWA (installabile come app)

---

## 🔒 Sicurezza & Privacy

✅ Nessuna API key hardcoded  
✅ Nessun dato viene tracciato o venduto  
✅ Tutto rimane nel tuo browser (localStorage locale)  
✅ CSP header configurato  
✅ Open-Meteo rispetta la privacy

---

## 📞 Domande?

Se trovi bug o vuoi suggerimenti:
- Controlla console del browser (F12)
- Leggi i messaggi di errore
- Prova su città diverse

---

## 📜 Licenze

- **App:** MIT - fai quello che vuoi (dai crediti)
- **Open-Meteo API:** CC BY 4.0 - vedi THIRD-PARTY-LICENSES.txt

---

**Built with ❤️ and real-time weather data** 🌍📱

Happy forecasting! 🌤️
  - Timestamp
- Supporto caching (30min TTL) per ridurre chiamate ripetute
- Gestione resiliente del fallimento di una città (resto continua)
- Messaggi utente per errori e stato (input vuoto, città non trovata, rete non disponibile)
- Tema scuro/chiaro con preferenza memorizzata in `localStorage`
- Drag & drop per riordinare le città visualizzate
- Cuore/favorito per ogni scheda (persistenza in `localStorage`)
- Ripristino preferiti/ordine all'apertura
- Content Security Policy in `index.html` per sicurezza XSS

---

## Struttura progetto

- `index.html`: entry point UI e caricamento `src/app.js`
- `styles/main.css`: stili base
- `src/app.js`: logica interazioni UI e chiamate API multiple
- `src/api.js`: wrapper per API Open-Meteo + caching + formattazione
- `src/simple-cache.js`: implementazione cache TTL
- `src/utils.js`: helper UI (showError, hideError, formattazioni)
- `tests/`: test unitari (Jest + @testing-library)
- `README.md`: documentazione
- `THIRD-PARTY-LICENSES.txt`: licenze dipendenze
- `LICENSE`: MIT project license

---

## Installazione e avvio

1. Clona il repository

```bash
git clone <url> weather-app
cd weather-app
```

2. Installa dipendenze (solo test/build, non necessarie per l'uso statico)

```bash
npm install
```

3. Avvia server statico locale (opzionale)

```bash
npm run dev
```

4. Apri `http://localhost:8000` oppure apri `index.html` direttamente nel browser.

---

## Esempio d'uso

- Inserisci `Tokyo` e clicca `Cerca`
- App mostra meteo corrente, vento e descrizione
- Inserisci `Roma, Milano` per visualizzare 2 città in simultanea
- Se il nome non esiste, appare un messaggio di errore specifico

---

## API e flusso di dati

1. `geocodeCity(city)` - trasforma nome città in lat/lon via Open-Meteo geocoding
2. `fetchCurrentWeather(lat, lon)` - recupera meteo attuale via Open-Meteo
3. `getCityCurrentWeather(city)` - unisce i due passaggi, uso cache
4. `getMultipleCitiesWeather(cities)` - batch parallelo con Promise.allSettled

---

## Test

Esegui i test con

```bash
npm test
```

### Stack test
- Jest
- @testing-library/dom
- @testing-library/jest-dom
- msw (mock delle API)

> Attenzione: in ambiente locale alcuni moduli ESM di `msw` potrebbero richiedere configurazione aggiuntiva per Jest.

---

## Sicurezza e privacy

- Nessuna chiave API nel codice
- Dati di localizzazione non persistenti (solo temporanei in cache in memoria)
- Politica CSP in `index.html`
- Avviso privacy in footer: non raccoglie dati personali, solo richieste meteo ai provider pubblici

---

## Licenze

- Progetto: MIT (`LICENSE`)
- Dipendenze: MIT/ISC/BSD/Apache-2.0 (vedi `THIRD-PARTY-LICENSES.txt`)
- Possibile uso commerciale, soggetto al mantenimento degli avvisi di copyright

---

## Pulizia recente (refactor)

Rimossi file non necessari per mantenere un repository minimal:
- Esempi di cache extra (`src/cache-examples.js`, `src/simple-cache-usage.js`)
- Implementazione estesa `src/cache.js` (non usata nel flusso attuale)
- file di test indipendenti non usati (`debug-test.js`, `test-*`)

---

## Come contribuire

- Apri issue per bug/funzionalità
- Fork + PR con branch chiaro
- Mantieni lo stile e la documentazione aggiornata

---

## Info aggiuntive

Questa è una demo di un'app meteo didattica: se hai bisogno di ottenere prestazioni reali, aggiungi controlli di rate-limit, un backend proxy e la gestione avanzata di cache lato server.
