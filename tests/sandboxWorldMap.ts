import { WorldMapEngine } from './WorldMapEngine';

class WorldMapApp {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private map: WorldMapEngine;

  private mouseX: number = 0;
  private mouseY: number = 0;
  private isMouseDown: boolean = false;
  private lastTime: number = 0;

  constructor() {
    this.canvas = document.getElementById('mapCanvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;
    this.map = new WorldMapEngine();

    this.setupListeners();
    this.init();
  }

  private async init() {
    await this.map.init();
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  private setupListeners() {
    // Mouse Move (Hover)
    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
    });

    // Mouse Down (Selection and Actions)
    this.canvas.addEventListener('mousedown', (e) => {
      this.isMouseDown = true;
      const rect = this.canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (this.canvas.height / rect.height);

      if (e.button === 0) { // Left click
        // 1. Check Act switching buttons (< and >) in top header
        if (this.map.handleHeaderClick(this.mouseX, this.mouseY, this.canvas.width)) {
          return;
        }

        // 2. Direct click on Waypoint to travel
        const wp = this.map.getWaypointAt(this.mouseX, this.mouseY);
        if (wp) {
          this.map.selectedWaypointId = wp.id;
          console.log(`Departing to waypoint: ${wp.name} (${wp.type})`);
          alert(`[TRAVEL] Departing to: ${wp.name}\nMode: Continuous Horde Farm\nRecommended Level: ${wp.levelReq}`);
        }
      }
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDown = false;
    });

    // Prevent default context menu
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private loop(currentTime: number) {
    const dt = Math.min(0.1, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    this.map.update(dt);

    const hovered = this.map.getWaypointAt(this.mouseX, this.mouseY);
    this.map.draw(this.ctx, this.canvas.width, this.canvas.height, hovered?.id, this.mouseX, this.mouseY, this.isMouseDown);

    requestAnimationFrame((t) => this.loop(t));
  }
}

new WorldMapApp();
