import { GameEngine } from './GameEngine';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
  if (canvas) {
    const engine = new GameEngine(canvas);
    engine.init();
  }
});
