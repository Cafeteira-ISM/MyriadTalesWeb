const fs = require('fs');
const path = require('path');
const https = require('https');

const ROBLOX_API_KEY = 'zJy6qUYng0iVUZf1hA/fm4G/hzGWmNDbF6TC3sf6T8xqBHJ+ZXlKaGJHY2lPaUpTVXpJMU5pSXNJbXRwWkNJNkluTnBaeTB5TURJeExUQTNMVEV6VkRFNE9qVXhPalE1V2lJc0luUjVjQ0k2SWtwWFZDSjkuZXlKaGRXUWlPaUpTYjJKc2IzaEpiblJsY201aGJDSXNJbWx6Y3lJNklrTnNiM1ZrUVhWMGFHVnVkR2xqWVhScGIyNVRaWEoyYVdObElpd2lZbUZ6WlVGd2FVdGxlU0k2SW5wS2VUWnhWVmx1WnpCcFZsVmFaakZvUVM5bWJUUkhMMmg2UjFkdFRrUmlSalpVUXpOelpqWlVPSGh4UWtoS0t5SXNJbTkzYm1WeVNXUWlPaUk1TlRneU16WXhNREkzSWl3aVpYaHdJam94TnprMU5ERXdNamd5TENKcFlYUWlPakUzT1RVME1EWTJPRElzSW01aVppSTZNVGM1TlRRd05qWTRNbjAuTndTQU80N0JxRDhYX0Nyckc0ak9Mb3FWNjRFdDBVZ2hKRnZtRVZiMmRZbjVMVzEyZmVfSGZ5b2VPbWQxeDYtOTV0TTJJSnJhVHNCNTJWU25YeG5VU2Nxc3F0eTRxLTRvN2RoaWxaZGhsVE9vTDY0dGpHeXdUTnV1Njk5SUpXcmw2VzItMy1ZQ1JockNuQTRlVmVnNkN6RHhCazdxeUluRlk0bENJcDRPMmVWSF8wQThOVjVWdHQ5UFJiUERBdGZZOGRXZ1Nnd3BjOG1ETDJ0aVVYYVFuTXY5amVKZ0xNSTBQSU81eUhyOFRRRFB3ZC1yUXRFa0xzZjl2cko4RXdRUTQtZHQ4SU91WDByVDJLWUFzZGNFTXRZdzZHVVpaUlc3cTBLUmNNNHFtWWM1UVhkb2VFcnVjTEZaZk5Pck1QZFJvblhTcXU3dUpzcVdESGdPMk1GLUhB';
const USER_ID = '9582361027';

// Arquivo de catálogo local de IDs da nuvem
const CATALOG_PATH = path.resolve(__dirname, 'sprite_cloud_catalog.json');

function loadCatalog() {
  if (fs.existsSync(CATALOG_PATH)) {
    try { return JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')); } catch (e) {}
  }
  return {};
}

function saveCatalog(cat) {
  fs.writeFileSync(CATALOG_PATH, JSON.stringify(cat, null, 2));
}

// Upload de uma imagem diretamente para a nuvem da Roblox Open Cloud
function uploadToOpenCloud(filePath, displayName) {
  return new Promise((resolve, reject) => {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const fileData = fs.readFileSync(filePath);

    const requestJson = JSON.stringify({
      assetType: 'Decal',
      displayName: displayName || path.basename(filePath, '.png'),
      description: 'Auto uploaded sprite for Myriad Tales',
      creationContext: {
        creator: { userId: USER_ID }
      }
    });

    let body = [];
    body.push(Buffer.from('--' + boundary + '\r\n'));
    body.push(Buffer.from('Content-Disposition: form-data; name="request"\r\n\r\n'));
    body.push(Buffer.from(requestJson + '\r\n'));

    body.push(Buffer.from('--' + boundary + '\r\n'));
    body.push(Buffer.from('Content-Disposition: form-data; name="fileContent"; filename="' + path.basename(filePath) + '"\r\n'));
    body.push(Buffer.from('Content-Type: image/png\r\n\r\n'));
    body.push(fileData);
    body.push(Buffer.from('\r\n--' + boundary + '--\r\n'));

    const fullBody = Buffer.concat(body);

    const req = https.request({
      hostname: 'apis.roblox.com',
      path: '/assets/v1/assets',
      method: 'POST',
      headers: {
        'x-api-key': ROBLOX_API_KEY,
        'Content-Type': 'multipart/form-data; boundary=' + boundary,
        'Content-Length': fullBody.length
      }
    }, res => {
      let respData = '';
      res.on('data', c => respData += c);
      res.on('end', () => {
        if (res.statusCode === 200) {
          try {
            const parsed = JSON.parse(respData);
            if (parsed.operationId) {
              // Espera o processamento da operação
              pollOperation(parsed.operationId, resolve, reject);
            } else if (parsed.response && parsed.response.assetId) {
              resolve(parsed.response.assetId);
            } else {
              reject(new Error('Resposta inesperada: ' + respData));
            }
          } catch (e) {
            reject(e);
          }
        } else {
          reject(new Error(`HTTP ${res.statusCode}: ${respData}`));
        }
      });
    });

    req.on('error', reject);
    req.write(fullBody);
    req.end();
  });
}

function pollOperation(opId, resolve, reject) {
  let attempts = 0;
  const interval = setInterval(() => {
    attempts++;
    https.get({
      hostname: 'apis.roblox.com',
      path: '/assets/v1/operations/' + opId,
      headers: { 'x-api-key': ROBLOX_API_KEY }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(d);
          if (parsed.done) {
            clearInterval(interval);
            if (parsed.response && parsed.response.assetId) {
              resolve(parsed.response.assetId);
            } else {
              reject(new Error('Operacao concluida sem assetId: ' + d));
            }
          } else if (attempts > 15) {
            clearInterval(interval);
            reject(new Error('Timeout aguardando upload na nuvem'));
          }
        } catch (e) {
          clearInterval(interval);
          reject(e);
        }
      });
    }).on('error', err => {
      clearInterval(interval);
      reject(err);
    });
  }, 1000);
}

// Split hero_clean_body_64 em Top e Bottom
function splitCleanBody() {
  const cleanPath = path.resolve(__dirname, 'src/assets/characters/hero_clean_body_64.png');
  if (!fs.existsSync(cleanPath)) return;
  try {
    const { PNG } = require('pngjs');
    const data = fs.readFileSync(cleanPath);
    const src = PNG.sync.read(data);
    const w = src.width;
    const h = src.height;

    const top = new PNG({ width: w, height: h });
    const bottom = new PNG({ width: w, height: h });
    top.data.fill(0);
    bottom.data.fill(0);

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (w * y + x) << 2;
        if (y <= 31) {
          top.data[idx] = src.data[idx];
          top.data[idx+1] = src.data[idx+1];
          top.data[idx+2] = src.data[idx+2];
          top.data[idx+3] = src.data[idx+3];
        } else {
          bottom.data[idx] = src.data[idx];
          bottom.data[idx+1] = src.data[idx+1];
          bottom.data[idx+2] = src.data[idx+2];
          bottom.data[idx+3] = src.data[idx+3];
        }
      }
    }

    fs.writeFileSync(path.resolve(__dirname, 'src/assets/characters/hero_body_top_64.png'), PNG.sync.write(top));
    fs.writeFileSync(path.resolve(__dirname, 'src/assets/characters/hero_body_bottom_64.png'), PNG.sync.write(bottom));
    console.log('[AUTO-SPLIT] hero_clean_body_64 fatiado em Top e Bottom na cintura!');
  } catch (err) {
    console.error('[ERRO SPLIT]:', err.message);
  }
}

async function syncFile(fullPath) {
  const filename = path.basename(fullPath);
  console.log(`\n[NUVEM ROBLOX] Enviando ${filename} diretamente para a nuvem da Roblox...`);

  if (filename === 'hero_clean_body_64.png') {
    splitCleanBody();
    await syncFile(path.resolve(__dirname, 'src/assets/characters/hero_body_top_64.png'));
    await syncFile(path.resolve(__dirname, 'src/assets/characters/hero_body_bottom_64.png'));
    return;
  }

  try {
    const assetId = await uploadToOpenCloud(fullPath, filename.replace('.png', ''));
    console.log(`[SUCESSO] ${filename} -> rbxassetid://${assetId}`);

    const catalog = loadCatalog();
    catalog[filename] = `rbxassetid://${assetId}`;
    saveCatalog(catalog);

    // Também copia para a pasta local como fallback
    copyToStudioLocal(fullPath, filename);
  } catch (err) {
    console.error(`[FALHA NUVEM] ${filename}:`, err.message);
  }
}

function copyToStudioLocal(srcFile, filename) {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return;
  const versionsDir = path.join(localAppData, 'Roblox', 'Versions');
  if (!fs.existsSync(versionsDir)) return;

  const entries = fs.readdirSync(versionsDir);
  for (const entry of entries) {
    const candidate = path.join(versionsDir, entry);
    if (fs.existsSync(path.join(candidate, 'RobloxStudioBeta.exe'))) {
      const contentMyriad = path.join(candidate, 'content', 'myriad');
      if (!fs.existsSync(contentMyriad)) fs.mkdirSync(contentMyriad, { recursive: true });
      fs.copyFileSync(srcFile, path.join(contentMyriad, filename));
      break;
    }
  }
}

async function main() {
  console.log('======================================================');
  console.log('[ROBLOX OPEN CLOUD ATIVO] Sincronizador Automatico');
  console.log('Sempre que salvar no Aseprite/Photoshop, o arquivo sobe');
  console.log('direto para a Nuvem da Roblox com ID oficial e sem bugs de cache!');
  console.log('======================================================\n');

  const watchDirs = [
    path.resolve(__dirname, 'src/assets/characters'),
    path.resolve(__dirname, 'src/assets/items')
  ];

  let timeoutMap = {};
  const onFileChange = (dir) => (eventType, filename) => {
    if (!filename || !filename.endsWith('.png')) return;
    if (filename.includes('_v') || filename.includes('Copia')) return;
    if (filename === 'hero_body_top_64.png' || filename === 'hero_body_bottom_64.png') return;

    clearTimeout(timeoutMap[filename]);
    timeoutMap[filename] = setTimeout(async () => {
      const fullPath = path.join(dir, filename);
      if (fs.existsSync(fullPath)) {
        await syncFile(fullPath);
      }
    }, 300);
  };

  for (const dir of watchDirs) {
    if (fs.existsSync(dir)) {
      fs.watch(dir, onFileChange(dir));
      console.log('Observando:', dir);
    }
  }
}

main();
