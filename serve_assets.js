import http from 'http';
import fs from 'fs';
import path from 'path';

const publicDir = 'c:\\Users\\igorm\\OneDrive\\Documents\\GitHub\\MyriadTalesWeb\\public';

const mimeTypes = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif'
};

const server = http.createServer((req, res) => {
  const safeSuffix = path.normalize(req.url).replace(/^(\.\.[\/\\])+/, '');
  const fileLoc = path.join(publicDir, safeSuffix);

  fs.readFile(fileLoc, (err, data) => {
    if (err) {
      res.writeHead(404, 'Not Found');
      res.end('404: File not found');
      return;
    }
    const ext = path.extname(fileLoc).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(data);
  });
});

server.listen(8099, '127.0.0.1', () => {
  console.log('Static asset server running on http://127.0.0.1:8099');
});
