// Loading Screen Prototype Sandbox
// Runs in /tests/loading-sandbox.html

interface LoadingTip {
  title: string;
  text: string;
}

const TIPS: LoadingTip[] = [
  {
    title: 'COMBATE TATICO',
    text: 'Inimigos de elite e mini-chefes possuem auras de dano elemental elevadas. Mantenha distancia!'
  },
  {
    title: 'POCOES ALQUIMICAS',
    text: 'Use as pocoes de vida e mana na hotbar para sobreviver a ondas intensas de inimigos.'
  },
  {
    title: 'ARVORE DE PASSIVAS',
    text: 'Gaste pontos de talento nas constelacoes estelares para desbloquear Keystones lendarias.'
  },
  {
    title: 'ASCENDANCIA DIVINA',
    text: 'Ao atingir o nivel necessario, escolha sua especializacao de Ascendancia para obter poderes supremos.'
  },
  {
    title: 'ZONAS SEGURAS',
    text: 'Cidades sao areas pacificas onde ferreiros e mercadores oferecem suprimentos vitais.'
  },
  {
    title: 'BLOQUEIO DE ITENS',
    text: 'Favorite itens preciosos em seu inventario para evitar vendas ou destruicao acidental.'
  }
];

class LoadingScreenSandbox {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private loadingIconImg: HTMLImageElement | null = null;
  private isAssetsLoaded = false;

  // Animation & Transition State
  public isLoading = false;
  public progress = 0; // 0.0 to 1.0
  public duration = 2.5; // seconds
  public timer = 0;
  public fadeAlpha = 1.0; // 0.0 to 1.0
  public state: 'idle' | 'fade_in' | 'loading' | 'fade_out' = 'loading';

  // Icon sprite sheet: 144x16 => 9 frames of 16x16
  private iconFrame = 0;
  private iconTimer = 0;
  private readonly totalFrames = 9;
  private readonly frameWidth = 16;
  private readonly frameHeight = 16;
  private readonly frameInterval = 0.08; // frame every 80ms

  // Current tip
  private currentTipIndex = 0;
  private autoRepeat = false;

  // Background particles (subtle dark fantasy embers / stardust)
  private particles: { x: number; y: number; speedY: number; speedX: number; size: number; alpha: number }[] = [];

  constructor() {
    this.canvas = document.getElementById('loadingCanvas') as HTMLCanvasElement;
    this.ctx = this.canvas.getContext('2d')!;

    this.initParticles();
    this.loadAssets();
    this.setupUI();

    let lastTime = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      this.update(dt);
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  private initParticles() {
    this.particles = [];
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        x: Math.random() * 1920,
        y: Math.random() * 1080,
        speedY: -15 - Math.random() * 25,
        speedX: (Math.random() - 0.5) * 15,
        size: 1 + Math.random() * 2.5,
        alpha: 0.1 + Math.random() * 0.4
      });
    }
  }

  private loadAssets() {
    this.loadingIconImg = new Image();
    this.loadingIconImg.src = '/textures/ui/loading_icon.png';
    this.loadingIconImg.onload = () => {
      this.isAssetsLoaded = true;
    };
  }

  private setupUI() {
    const btnTrigger = document.getElementById('btn-trigger');
    const btnQuick = document.getElementById('btn-quick');
    const btnToggle = document.getElementById('btn-toggle-auto');

    btnTrigger?.addEventListener('click', () => {
      this.startLoading(2.5);
    });

    btnQuick?.addEventListener('click', () => {
      this.startLoading(1.2);
    });

    btnToggle?.addEventListener('click', () => {
      this.autoRepeat = !this.autoRepeat;
      btnToggle.textContent = `AUTO REPEAT: ${this.autoRepeat ? 'ON' : 'OFF'}`;
      if (this.autoRepeat && this.state === 'idle') {
        this.startLoading(2.5);
      }
    });

    // Start initial loading test
    this.startLoading(2.5);
  }

  public startLoading(duration: number) {
    this.duration = duration;
    this.timer = 0;
    this.progress = 0;
    this.state = 'fade_in';
    this.fadeAlpha = 0;
    this.currentTipIndex = Math.floor(Math.random() * TIPS.length);
  }

  private update(dt: number) {
    // Update particles
    for (const p of this.particles) {
      p.y += p.speedY * dt;
      p.x += p.speedX * dt;
      if (p.y < -10) {
        p.y = 1090;
        p.x = Math.random() * 1920;
      }
    }

    // Update loading icon animation
    this.iconTimer += dt;
    if (this.iconTimer >= this.frameInterval) {
      this.iconTimer = 0;
      this.iconFrame = (this.iconFrame + 1) % this.totalFrames;
    }

    // Update state machine
    if (this.state === 'fade_in') {
      this.fadeAlpha += dt * 3.5;
      if (this.fadeAlpha >= 1.0) {
        this.fadeAlpha = 1.0;
        this.state = 'loading';
      }
    } else if (this.state === 'loading') {
      this.timer += dt;
      this.progress = Math.min(this.timer / this.duration, 1.0);

      if (this.timer >= this.duration) {
        this.state = 'fade_out';
      }
    } else if (this.state === 'fade_out') {
      this.fadeAlpha -= dt * 1.0;
      if (this.fadeAlpha <= 0) {
        this.fadeAlpha = 0;
        this.state = 'idle';
        if (this.autoRepeat) {
          setTimeout(() => {
            if (this.autoRepeat) this.startLoading(this.duration);
          }, 800);
        }
      }
    }
  }

  private draw() {
    this.ctx.clearRect(0, 0, 1920, 1080);

    // If completely idle or fading out, draw the underlying game world
    if (this.state === 'idle' || this.state === 'fade_out') {
      this.ctx.fillStyle = '#0f172a';
      this.ctx.fillRect(0, 0, 1920, 1080);

      this.ctx.fillStyle = '#64748b';
      this.ctx.font = '20px PressStart2P';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('[ JOGO CARREGADO / MUNDO ATIVO ]', 1920 / 2, 1080 / 2 - 20);
      this.ctx.font = '12px PressStart2P';
      this.ctx.fillText('Clique em TRIGGER LOADING acima para simular outra transição', 1920 / 2, 1080 / 2 + 25);

      // If fading out into the world, draw ONLY the dark curtain plane on top
      if (this.state === 'fade_out') {
        this.ctx.save();
        this.ctx.globalAlpha = Math.max(0, Math.min(1, this.fadeAlpha));
        this.ctx.fillStyle = '#050204';
        this.ctx.fillRect(0, 0, 1920, 1080);
        this.ctx.restore();
      }
      return;
    }

    this.ctx.save();
    this.ctx.globalAlpha = Math.max(0, Math.min(1, this.fadeAlpha));

    // 1. Static dark solid background (darkest crimson #190100)
    this.ctx.fillStyle = '#190100';
    this.ctx.fillRect(0, 0, 1920, 1080);

    // 2. Central Title (positioned higher up so it doesn't crowd tips)
    this.ctx.textAlign = 'center';
    this.ctx.font = '36px PressStart2P';
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.fillText('MYRIAD TALES', 960, 220);

    // 3. Tips & Lore (Dead Center of the screen)
    const tip = TIPS[this.currentTipIndex];
    if (tip) {
      const tipCenterY = 510;

      // Tip Header
      this.ctx.font = '13px PressStart2P';
      this.ctx.fillStyle = '#fbbf24';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(`DICA: ${tip.title}`, 960, tipCenterY);

      // Tip Description
      this.ctx.font = '10px PressStart2P';
      this.ctx.fillStyle = '#cbd5e1';
      this.ctx.fillText(tip.text, 960, tipCenterY + 36);
    }

    // 4. Progress Bar (Bottom Center - Vertically aligned with loading icon)
    const barWidth = 640;
    const barHeight = 24;
    const barX = (1920 - barWidth) / 2;
    // Align with loading icon (icon is 48px high, from y=982 to 1030, center is 1006)
    const barY = 994; // Center Y is 994 + 12 = 1006

    // Background slot
    this.ctx.fillStyle = '#0a0000';
    this.ctx.fillRect(barX, barY, barWidth, barHeight);

    // Progress Fill (Solid #750601 flat tone)
    const fillWidth = Math.max(0, Math.min(barWidth, barWidth * this.progress));
    if (fillWidth > 0) {
      this.ctx.fillStyle = '#750601';
      this.ctx.fillRect(barX + 2, barY + 2, fillWidth - 4, barHeight - 4);
    }

    // Outer Border (Solid #470400)
    this.ctx.strokeStyle = '#470400';
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(barX, barY, barWidth, barHeight);

    // Percentage Text
    this.ctx.font = '10px PressStart2P';
    this.ctx.fillStyle = '#e2e8f0';
    this.ctx.textAlign = 'center';
    const percentStr = `${Math.floor(this.progress * 100)}%`;
    this.ctx.fillText(percentStr, 960, barY + barHeight / 2 + 4);

    // 5. Animated Loading Icon (Bottom Right corner)
    if (this.isAssetsLoaded && this.loadingIconImg) {
      const scale = 3.0; // Scale 16x16 to 48x48
      const drawW = this.frameWidth * scale;
      const drawH = this.frameHeight * scale;
      const iconX = 1920 - drawW - 60;
      const iconY = 1080 - drawH - 50; // Y = 982 to 1030

      this.ctx.imageSmoothingEnabled = false;
      this.ctx.drawImage(
        this.loadingIconImg,
        this.iconFrame * this.frameWidth,
        0,
        this.frameWidth,
        this.frameHeight,
        iconX,
        iconY,
        drawW,
        drawH
      );
    }

    this.ctx.restore();
  }
}

// Instantiate once DOM is ready
window.addEventListener('DOMContentLoaded', () => {
  new LoadingScreenSandbox();
});
