const fs = require('fs');
const path = require('path');
const os = require('os');

// Encontra a pasta do Studio instalada
function getRobloxContentDir() {
  const localAppData = process.env.LOCALAPPDATA;
  if (!localAppData) return null;
  const versionsDir = path.join(localAppData, 'Roblox', 'Versions');
  if (!fs.existsSync(versionsDir)) return null;

  const entries = fs.readdirSync(versionsDir);
  for (const entry of entries) {
    const candidate = path.join(versionsDir, entry);
    if (fs.existsSync(path.join(candidate, 'RobloxStudioBeta.exe'))) {
      const contentMyriad = path.join(candidate, 'content', 'myriad');
      if (!fs.existsSync(contentMyriad)) {
        fs.mkdirSync(contentMyriad, { recursive: true });
      }
      return contentMyriad;
    }
  }
  return null;
}

// Recorta o corpo limpo em Top e Bottom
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
    console.log('[AUTO-SPLIT] hero_clean_body_64 dividido em Top e Bottom na cintura!');
  } catch (err) {
    console.error('[ERRO SPLIT]:', err.message);
  }
}

function syncAll(reason) {
  const timeStr = new Date().toLocaleTimeString();
  console.log(`\n[${timeStr}] --- SINCRONIZANDO SPRITES (${reason || 'Geral'}) ---`);
  splitCleanBody();

  const studioDir = getRobloxContentDir();
  if (!studioDir) {
    console.error('[ERRO] Pasta do Studio nao encontrada.');
    return;
  }

  const dirsToCopy = [
    path.resolve(__dirname, 'src/assets/characters'),
    path.resolve(__dirname, 'src/assets/items')
  ];

  let count = 0;
  for (const dir of dirsToCopy) {
    if (fs.existsSync(dir)) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        if (file.endsWith('.png')) {
          const srcFile = path.join(dir, file);
          const destFile = path.join(studioDir, file);
          try {
            fs.copyFileSync(srcFile, destFile);
            count++;
          } catch (e) {}
        }
      }
    }
  }

  console.log(`[OK] ${count} sprites atualizados em rbxasset://myriad/ instantaneamente.`);
}

// Sincronização inicial
syncAll('Inicializacao');

const isWatch = process.argv.includes('--watch') || process.argv.includes('-w');

if (isWatch) {
  console.log('\n======================================================');
  console.log('[WATCH ATIVO] O sincronizador esta observando:');
  console.log('1. Qualquer arquivo PNG salvo no Aseprite ou Photoshop');
  console.log('2. Sempre que voce der PLAY, RUN ou STOP no Roblox Studio!');
  console.log('======================================================\n');

  // 1. Observador de pastas locais de assets
  const watchDirs = [
    path.resolve(__dirname, 'src/assets/characters'),
    path.resolve(__dirname, 'src/assets/items')
  ];

  let assetTimeout = null;
  const onAssetChange = (eventType, filename) => {
    if (!filename || !filename.endsWith('.png')) return;
    if (filename.includes('hero_body_top_64') || filename.includes('hero_body_bottom_64')) return;
    clearTimeout(assetTimeout);
    assetTimeout = setTimeout(() => {
      syncAll(`Arquivo editado: ${filename}`);
    }, 250);
  };

  for (const dir of watchDirs) {
    if (fs.existsSync(dir)) {
      fs.watch(dir, onAssetChange);
    }
  }

  // 2. Observador de eventos do Roblox Studio (Play, Run, Stop criam/modificam logs de sessao)
  const logDir = path.join(os.homedir(), 'AppData', 'Local', 'Roblox', 'logs');
  if (fs.existsSync(logDir)) {
    let studioTimeout = null;
    fs.watch(logDir, (eventType, filename) => {
      if (!filename || !filename.endsWith('.log')) return;
      clearTimeout(studioTimeout);
      studioTimeout = setTimeout(() => {
        syncAll('Evento Roblox Studio (Play / Run / Stop)');
      }, 400);
    });
  }
}
