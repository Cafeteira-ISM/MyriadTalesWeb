import { SandboxPassiveTree } from './SandboxPassiveTree';

class SandboxApp {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private tree: SandboxPassiveTree;

  private isDragging: boolean = false;
  private lastMouseX: number = 0;
  private lastMouseY: number = 0;
  private mouseX: number = 0;
  private mouseY: number = 0;

  private lastTime: number = 0;

  constructor() {
    this.canvas = document.getElementById('treeCanvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.tree = new SandboxPassiveTree();

    this.setupListeners();
    this.init();
  }

  private async init() {
    await this.tree.init();
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private setupListeners() {
    // Buttons in UI
    const resetBtn = document.getElementById('btn-reset-points');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => this.tree.resetTree());
    }

    const recenterBtn = document.getElementById('btn-recenter');
    if (recenterBtn) {
      recenterBtn.addEventListener('click', () => this.tree.recenter());
    }

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.tree.recenter();
      }
      if (e.code === 'KeyR') {
        this.tree.resetTree();
      }
    });

    // Mouse Move & Dragging
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const currentX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      const currentY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

      if (this.isDragging) {
        this.tree.panX += currentX - this.lastMouseX;
        this.tree.panY += currentY - this.lastMouseY;
      }

      this.lastMouseX = currentX;
      this.lastMouseY = currentY;
      this.mouseX = currentX;
      this.mouseY = currentY;
    });

    // Mouse Down (Drag or Allocate)
    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.lastMouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.lastMouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

      if (e.button === 0) { // Left click
        // 1. Check Top Header COMBAT tab click (Returns to main game)
        if (this.mouseY >= 16 && this.mouseY <= 52) {
          if (this.mouseX >= 350 && this.mouseX <= 470) {
            window.location.href = '/';
            return;
          }
        }

        // 2. Check RESET POINTS button click (underneath header at y: 74)
        const resetBtnX = this.canvas.width - 180;
        const resetBtnY = 74;
        const resetBtnW = 160;
        const resetBtnH = 36;
        if (this.mouseX >= resetBtnX && this.mouseX <= resetBtnX + resetBtnW && this.mouseY >= resetBtnY && this.mouseY <= resetBtnY + resetBtnH) {
          this.tree.resetTree();
          return;
        }

        const node = this.tree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
        if (node) {
          this.tree.allocate(node.id);
        } else {
          this.isDragging = true;
        }
      } else if (e.button === 2) { // Right click = refund
        const node = this.tree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
        if (node) {
          this.tree.deallocate(node.id);
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isDragging = false;
    });

    // Prevent default context menu on right click
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Mouse Wheel Zoom
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const newZoom = Math.max(this.tree.minZoom, Math.min(this.tree.maxZoom, this.tree.zoom * zoomFactor));

      // Zoom towards mouse pointer
      const worldX = (this.mouseX - this.canvas.width / 2 - this.tree.panX) / this.tree.zoom;
      const worldY = (this.mouseY - this.canvas.height / 2 - this.tree.panY) / this.tree.zoom;

      this.tree.zoom = newZoom;

      this.tree.panX = this.mouseX - this.canvas.width / 2 - worldX * newZoom;
      this.tree.panY = this.mouseY - this.canvas.height / 2 - worldY * newZoom;
    }, { passive: false });
  }

  private loop(currentTime: number) {
    const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    this.tree.update(dt);

    const hovered = this.tree.getNodeAt(this.mouseX, this.mouseY, this.canvas.width, this.canvas.height);
    this.tree.draw(this.ctx, this.canvas.width, this.canvas.height, hovered?.id, this.mouseX, this.mouseY, this.isDragging);

    requestAnimationFrame((t) => this.loop(t));
  }
}

new SandboxApp();
