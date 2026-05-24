const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const url = require('url');
const selfsigned = require('selfsigned');

const useHttps = process.env.HTTPS === 'true' || process.env.HTTPS === '1' || process.argv.includes('--https');
const defaultPort = useHttps ? 3443 : 3000;
const port = process.env.PORT || defaultPort;
const publicDir = path.join(__dirname);

const mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json',
};

function parseMultipart(req, callback) {
  const contentType = req.headers['content-type'];
  if (!contentType || !contentType.includes('multipart/form-data')) {
    callback(null);
    return;
  }

  const boundary = contentType.split('boundary=')[1];
  if (!boundary) {
    callback(null);
    return;
  }

  let data = Buffer.alloc(0);

  req.on('data', (chunk) => {
    data = Buffer.concat([data, chunk]);
  });

  req.on('end', () => {
    try {
      const parts = data.toString().split('--' + boundary);
      const filePart = parts.find((part) => part.includes('filename='));

      if (!filePart) {
        callback(null);
        return;
      }

      const headerEnd = filePart.indexOf('\r\n\r\n');
      const footerStart = filePart.lastIndexOf('\r\n--');
      const fileContent = data.slice(
        data.indexOf(filePart) + filePart.indexOf('\r\n\r\n') + 4,
        data.indexOf(filePart) + footerStart
      );

      callback(fileContent);
    } catch (e) {
      callback(null);
    }
  });
}

function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;

  // Handle file upload
  if (pathname === '/upload' && req.method === 'POST') {
    parseMultipart(req, (fileContent) => {
      if (!fileContent) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Invalid file' }));
        return;
      }

      const profilePath = path.join(publicDir, 'profile.jpg');
      fs.writeFile(profilePath, fileContent, (err) => {
        if (err) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Upload failed' }));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      });
    });
    return;
  }

  // Serve static files
  const requestUrl = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(path.join(publicDir, requestUrl));

  if (!safePath.startsWith(publicDir)) {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Bad request');
    return;
  }

  fs.stat(safePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(safePath).toLowerCase();
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': contentType });
    fs.createReadStream(safePath).pipe(res);
  });
}

let server;

if (useHttps) {
  const attrs = selfsigned.generate(null, {
    days: 365,
    keySize: 2048,
    algorithm: 'sha256',
    extensions: [{ name: 'subjectAltName', altNames: [{ type: 2, value: 'localhost' }] }],
  });

  server = https.createServer(
    {
      key: attrs.private,
      cert: attrs.cert,
    },
    handleRequest
  );
} else {
  server = http.createServer(handleRequest);
}

server.listen(port, () => {
  const protocol = useHttps ? 'https' : 'http';
  console.log(`Local server running at ${protocol}://localhost:${port}`);
  console.log('Upload page: ' + protocol + '://localhost:' + port + '/upload.html');
  console.log('Press Ctrl+C to stop.');
});

