/**
 * Server locale semplice per eseguire l'app
 * Risolve l'errore CORS con i moduli ES
 */

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8000;

// Mappa MIME types
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  // Path richiesto
  let filePath = path.join(__dirname, req.url === '/' ? 'index.html' : req.url);
  
  // Leggi il file
  fs.readFile(filePath, (err, content) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404: File non trovato', 'utf-8');
      } else {
        res.writeHead(500);
        res.end(`Errore server: ${err}`, 'utf-8');
      }
      return;
    }
    
    // Guarda l'estensione del file
    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'text/plain';
    
    // Invia file con header CORS
    res.writeHead(200, {
      'Content-Type': contentType,
      'Access-Control-Allow-Origin': '*'
    });
    res.end(content, 'utf-8');
  });
});

server.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║  🌍 Server avviato!               ║`);
  console.log(`╠══════════════════════════════════════╣`);
  console.log(`║  URL: http://localhost:${PORT}         ║`);
  console.log(`║  Premi Ctrl+C per spegnere            ║`);
  console.log(`╚══════════════════════════════════════╝\n`);
});
