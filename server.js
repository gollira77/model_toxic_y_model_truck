const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 5000;

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  // Strip query parameters
  const urlPath = req.url.split('?')[0];
  const safeUrl = urlPath === '/' ? '/index.html' : urlPath;
  const filePath = path.join(__dirname, safeUrl);

  // Security: check that the file remains within the directory to prevent path traversal
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Access Denied');
    return;
  }

  const extname = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extname] || 'application/octet-stream';

  fs.readFile(filePath, (error, content) => {
    if (error) {
      if (error.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/html' });
        res.end('<h1>404 Archivo No Encontrado</h1>', 'utf-8');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(`Error interno del servidor: ${error.code}`);
      }
    } else {
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(content, 'utf-8');
    }
  });
});

server.listen(PORT, () => {
  console.log(`\x1b[36m%s\x1b[0m`, `=====================================================`);
  console.log(`\x1b[32m%s\x1b[0m`, `  Servidor TensorFlow.js ejecutándose con éxito!`);
  console.log(`\x1b[32m%s\x1b[0m`, `  Dirección local: http://localhost:${PORT}`);
  console.log(`\x1b[36m%s\x1b[0m`, `=====================================================`);
  console.log(`Presiona Ctrl+C para detener el servidor...`);
});
