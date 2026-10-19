// Sprite Studio Implementation
let manifest: string[] = [];
let filteredManifest: string[] = [];
let currentImage: HTMLImageElement | null = null;
let currentImagePath: string = '';

let gridSnap = 32;
let zoomLevel = 3;
let selection = { x: 0, y: 0, w: 32, h: 32 };
let isDragging = false;
let startX = 0;
let startY = 0;

interface AnimFrame {
  img: HTMLImageElement;
  x: number;
  y: number;
  w: number;
  h: number;
}
let animFrames: AnimFrame[] = [];
let currentFrameIdx = 0;
let isPlaying = true;
let fps = 8;
let lastFrameTime = 0;

const sourceCanvas = document.getElementById('sourceCanvas') as HTMLCanvasElement;
const srcCtx = sourceCanvas.getContext('2d')!;
const previewCanvas = document.getElementById('previewCanvas') as HTMLCanvasElement;
const prevCtx = previewCanvas.getContext('2d')!;

const assetListEl = document.getElementById('asset-list') as HTMLUListElement;
const searchInput = document.getElementById('search-input') as HTMLInputElement;
const gridSelect = document.getElementById('grid-select') as HTMLSelectElement;
const zoomRange = document.getElementById('zoom-range') as HTMLInputElement;
const zoomVal = document.getElementById('zoom-val') as HTMLSpanElement;
const fpsRange = document.getElementById('fps-range') as HTMLInputElement;
const fpsVal = document.getElementById('fps-val') as HTMLSpanElement;
const framesContainer = document.getElementById('frames-container') as HTMLDivElement;
const frameCountEl = document.getElementById('frame-count') as HTMLSpanElement;
const addFrameBtn = document.getElementById('add-frame-btn') as HTMLButtonElement;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const playBtn = document.getElementById('play-btn') as HTMLButtonElement;
const clearAnimBtn = document.getElementById('clear-anim-btn') as HTMLButtonElement;

async function init() {
  try {
    const res = await fetch('/raw_assets_manifest.json');
    manifest = await res.json();
    filteredManifest = manifest;
    renderAssetList();

    // Default select first character or sheet
    const defaultAsset = manifest.find(p => p.toLowerCase().includes('soldier') || p.toLowerCase().includes('dungeon') || p.includes('All.png')) || manifest[0];
    if (defaultAsset) loadAsset(defaultAsset);
  } catch (e) {
    console.error('Failed to load asset manifest', e);
  }

  setupEventListeners();
  requestAnimationFrame(animLoop);
}

function renderAssetList() {
  assetListEl.innerHTML = '';
  // Show first 150 matching to maintain ultra performance
  const displayList = filteredManifest.slice(0, 150);

  displayList.forEach(path => {
    const li = document.createElement('li');
    li.title = path;
    const parts = path.split('/');
    li.textContent = parts[parts.length - 1];
    if (path === currentImagePath) li.classList.add('active');

    li.onclick = () => loadAsset(path);
    assetListEl.appendChild(li);
  });
}

function loadAsset(path: string) {
  currentImagePath = path;
  renderAssetList();

  const img = new Image();
  img.src = '/' + path;
  img.onload = () => {
    currentImage = img;
    sourceCanvas.width = img.width;
    sourceCanvas.height = img.height;
    updateZoom();
    renderSource();
  };
}

function updateZoom() {
  sourceCanvas.style.width = `${sourceCanvas.width * zoomLevel}px`;
  sourceCanvas.style.height = `${sourceCanvas.height * zoomLevel}px`;
}

function renderSource() {
  if (!currentImage) return;

  srcCtx.clearRect(0, 0, sourceCanvas.width, sourceCanvas.height);
  srcCtx.drawImage(currentImage, 0, 0);

  // Draw Grid if snap enabled
  if (gridSnap > 0) {
    srcCtx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    srcCtx.lineWidth = 1;
    for (let x = 0; x < sourceCanvas.width; x += gridSnap) {
      srcCtx.beginPath();
      srcCtx.moveTo(x, 0);
      srcCtx.lineTo(x, sourceCanvas.height);
      srcCtx.stroke();
    }
    for (let y = 0; y < sourceCanvas.height; y += gridSnap) {
      srcCtx.beginPath();
      srcCtx.moveTo(0, y);
      srcCtx.lineTo(sourceCanvas.width, y);
      srcCtx.stroke();
    }
  }

  // Draw Selection Box
  srcCtx.strokeStyle = '#38bdf8';
  srcCtx.lineWidth = 2;
  srcCtx.strokeRect(selection.x, selection.y, selection.w, selection.h);
  srcCtx.fillStyle = 'rgba(56, 189, 248, 0.2)';
  srcCtx.fillRect(selection.x, selection.y, selection.w, selection.h);
}

function setupEventListeners() {
  searchInput.oninput = () => {
    const q = searchInput.value.toLowerCase();
    filteredManifest = manifest.filter(p => p.toLowerCase().includes(q));
    renderAssetList();
  };

  gridSelect.onchange = () => {
    gridSnap = parseInt(gridSelect.value);
    if (gridSnap > 0) {
      selection.w = gridSnap;
      selection.h = gridSnap;
    }
    renderSource();
  };

  zoomRange.oninput = () => {
    zoomLevel = parseInt(zoomRange.value);
    zoomVal.textContent = `${zoomLevel}x`;
    updateZoom();
  };

  fpsRange.oninput = () => {
    fps = parseInt(fpsRange.value);
    fpsVal.textContent = `${fps}`;
  };

  // Canvas Mouse Dragging & Slicing
  sourceCanvas.onmousedown = (e) => {
    if (!currentImage) return;
    isDragging = true;
    const rect = sourceCanvas.getBoundingClientRect();
    const scaleX = sourceCanvas.width / rect.width;
    const scaleY = sourceCanvas.height / rect.height;

    let x = (e.clientX - rect.left) * scaleX;
    let y = (e.clientY - rect.top) * scaleY;

    if (gridSnap > 0) {
      x = Math.floor(x / gridSnap) * gridSnap;
      y = Math.floor(y / gridSnap) * gridSnap;
      selection = { x, y, w: gridSnap, h: gridSnap };
    } else {
      startX = x;
      startY = y;
      selection = { x, y, w: 1, h: 1 };
    }
    renderSource();
  };

  window.onmousemove = (e) => {
    if (!isDragging || !currentImage) return;
    const rect = sourceCanvas.getBoundingClientRect();
    const scaleX = sourceCanvas.width / rect.width;
    const scaleY = sourceCanvas.height / rect.height;

    let currentX = (e.clientX - rect.left) * scaleX;
    let currentY = (e.clientY - rect.top) * scaleY;

    if (gridSnap === 0) {
      selection.x = Math.min(startX, currentX);
      selection.y = Math.min(startY, currentY);
      selection.w = Math.abs(currentX - startX);
      selection.h = Math.abs(currentY - startY);
      renderSource();
    }
  };

  window.onmouseup = () => {
    isDragging = false;
  };

  // Animation timeline actions
  addFrameBtn.onclick = () => {
    if (!currentImage) return;
    animFrames.push({
      img: currentImage,
      x: selection.x,
      y: selection.y,
      w: selection.w,
      h: selection.h
    });
    updateFramesUI();
  };

  clearAnimBtn.onclick = () => {
    animFrames = [];
    currentFrameIdx = 0;
    updateFramesUI();
  };

  playBtn.onclick = () => {
    isPlaying = !isPlaying;
    playBtn.textContent = isPlaying ? 'Pause' : 'Play';
  };

  exportBtn.onclick = () => {
    if (!currentImage) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = selection.w;
    exportCanvas.height = selection.h;
    const expCtx = exportCanvas.getContext('2d')!;
    expCtx.drawImage(
      currentImage,
      selection.x, selection.y, selection.w, selection.h,
      0, 0, selection.w, selection.h
    );

    const a = document.createElement('a');
    a.download = `sprite_${selection.w}x${selection.h}.png`;
    a.href = exportCanvas.toDataURL('image/png');
    a.click();
  };
}

function updateFramesUI() {
  frameCountEl.textContent = `${animFrames.length}`;
  framesContainer.innerHTML = '';

  animFrames.forEach((frame, idx) => {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    canvas.classList.add('frame-thumb');
    if (idx === currentFrameIdx) canvas.classList.add('selected');

    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(frame.img, frame.x, frame.y, frame.w, frame.h, 0, 0, 48, 48);

    canvas.onclick = () => {
      currentFrameIdx = idx;
      updateFramesUI();
    };

    framesContainer.appendChild(canvas);
  });
}

function animLoop(time: number) {
  if (isPlaying && animFrames.length > 0) {
    if (time - lastFrameTime >= 1000 / fps) {
      currentFrameIdx = (currentFrameIdx + 1) % animFrames.length;
      lastFrameTime = time;
      updateFramesUI();
    }
  }

  // Draw current animation frame
  prevCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  if (animFrames.length > 0 && animFrames[currentFrameIdx]) {
    const f = animFrames[currentFrameIdx];
    prevCtx.imageSmoothingEnabled = false;
    prevCtx.drawImage(f.img, f.x, f.y, f.w, f.h, 0, 0, previewCanvas.width, previewCanvas.height);
  }

  requestAnimationFrame(animLoop);
}

init();
