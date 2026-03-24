/**
 * @jest-environment jsdom
 */
import { convertToFahrenheit, formatTempC, showError, hideError } from '../src/utils.js';

describe('utils.js', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="error" class="error hidden"></div>
    `;
  });

  test('convertToFahrenheit: converte e formatta a 2 decimali', () => {
    const out = convertToFahrenheit(20);
    expect(out.success).toBe(true);
    expect(out.result.fahrenheit).toBe(68.00);
    expect(out.result.formatted).toBe('68.00 °F');
  });

  test('convertToFahrenheit: gestisce input non numerico', () => {
    const out = convertToFahrenheit('abc');
    expect(out.success).toBe(false);
    expect(out.error).toMatch(/deve essere un numero/i);
  });

  test('convertToFahrenheit: edge -40°C → -40.00°F', () => {
    const out = convertToFahrenheit(-40);
    expect(out.success).toBe(true);
    expect(out.result.fahrenheit).toBe(-40.00);
  });

  test('formatTempC: 20.04 → "20.0 °C"', () => {
    expect(formatTempC('20.04')).toBe('20.0 °C');
  });

  test('showError / hideError: aggiornano DOM e classi', () => {
    showError('Errore di prova');
    const err = document.getElementById('error');
    expect(err).toHaveTextContent('Errore di prova');
    expect(err.classList.contains('hidden')).toBe(false);

    hideError();
    expect(err.classList.contains('hidden')).toBe(true);
  });
});