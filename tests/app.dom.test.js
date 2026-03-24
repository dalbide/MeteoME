/**
 * @jest-environment jsdom
 */
import { renderCurrent, initApp } from '../src/app.js';

// Mock delle funzioni di utils che app.js usa via import
jest.unstable_mockModule('../src/utils.js', () => ({
  showError: jest.fn(),
  hideError: jest.fn(),
  formatTempC: (t) => `${Number(t).toFixed(1)} °C`,
  formatWind: (mps) => `${mps} m/s`,
  formatDeg: (d) => `${d}°`,
  convertToFahrenheit: (c) => ({ success: true, result: { formatted: `${((c*9/5)+32).toFixed(2)} °F` } })
}));

describe('app.js DOM', () => {
  beforeEach(async () => {
    document.body.innerHTML = `
      <form id="searchForm"><input id="cityInput"/><button type="submit">Cerca</button></form>
      <div id="unitToggle">
        <input type="radio" name="unit" value="c" checked>
        <input type="radio" name="unit" value="f">
      </div>
      <section id="result" class="hidden">
        <h2 id="location"></h2>
        <div id="current" class="card"></div>
        <div id="forecast" class="forecast"></div>
      </section>
      <div id="error" class="error hidden"></div>
    `;

    await initApp(); // collega eventi e stato interno
  });

  test('renderCurrent: mostra °C di default', async () => {
    const sample = { temperature: 20, windspeed: 3, winddirection: 180, description: 'Sereno', time: '2026-03-23T10:00' };
    renderCurrent(sample);
    expect(document.getElementById('current').textContent).toMatch(/20\.0 °C/);
    expect(document.getElementById('current').textContent).toMatch(/Sereno/);
  });

  test('toggle °C → °F ri-renderizza senza fetch', async () => {
    const sample = { temperature: 20, windspeed: 3, winddirection: 180, description: 'Sereno', time: '2026-03-23T10:00' };
    renderCurrent(sample);

    // Seleziona °F
    const fRadio = document.querySelector('input[name="unit"][value="f"]');
    fRadio.checked = true;
    fRadio.dispatchEvent(new Event('change', { bubbles: true }));

    expect(document.getElementById('current').textContent).toMatch(/68\.00 °F/);

    // Torna a °C
    const cRadio = document.querySelector('input[name="unit"][value="c"]');
    cRadio.checked = true;
    cRadio.dispatchEvent(new Event('change', { bubbles: true }));
    expect(document.getElementById('current').textContent).toMatch(/20\.0 °C/);
  });
});