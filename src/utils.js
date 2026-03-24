// --- Funzioni di utilità ---
function convertToFahrenheit(celsius) {
  const response = { success: false, input: celsius, result: null, error: null };
  if (celsius === null || celsius === undefined) { response.error = "Input mancante: specificare un valore numerico."; return response; }
  const value = Number(celsius);
  if (Number.isNaN(value)) { response.error = "Input non valido: il valore deve essere un numero."; return response; }
  const fahrenheit = (value * 9 / 5) + 32;
  response.success = true;
  response.result = { fahrenheit: Number(fahrenheit.toFixed(2)), formatted: `${fahrenheit.toFixed(2)} °F` };
  return response;
}

function formatTempC(t){ return `${Number(t).toFixed(1)} °C`; }
function formatWind(mps){ return `${mps} m/s`; }
function formatDeg(d){ return `${d}°`; }

function showError(message){
  const el = document.getElementById('error');
  el.textContent = message || "Si è verificato un errore.";
  el.classList.remove('hidden');
}
function hideError(){ document.getElementById('error').classList.add('hidden'); }

// --- Export per i test ---
export { convertToFahrenheit, formatTempC, formatWind, formatDeg, showError, hideError };