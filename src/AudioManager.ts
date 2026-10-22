// AudioManager.ts - Procedural and Asset-based Audio Subsystem for Myriad Tales
// Follows strict Anti-Allocation and Float Precision guidelines.

export class AudioManager {
  private static instance: AudioManager | null = null;
  private ctx: AudioContext | null = null;
  private buffers: Map<string, AudioBuffer> = new Map();
  private soundVolume: number = 0.15; // Reduced to 15% volume (half of 30%)
  public isMuted: boolean = false; // Master Mute
  public isEffectsMuted: boolean = false; // Effects Mute (spells, attacks, combat)

  private soundAliases: Record<string, string[]> = {
    'slash': ['slash.wav'],
    'hit': ['hit.wav', 'blunt_hit.wav'],
    'blunt_hit': ['blunt_hit.wav', 'hit.wav'],
    'crit_hit': ['critHit.wav', 'crit_hit.wav'],
    'fireball': ['fireball.wav'],
    'arrow_shot': ['arrow_shot.wav'],
    'monster_hurt': ['monster_hurt.wav'],
    'monster_death': ['monsterDeath.wav', 'monster_death.wav'],
    'player_hurt': ['playerHurt.wav', 'player_hurt.wav'],
    'coin': ['coin.wav'],
    'level_up': ['level_up.wav'],
    'item_rare': ['item_rare.wav'],
    'item_unique': ['item_unique.wav'],
    'potion_drink': ['potion_drink.wav'],
    'ui_click': ['ui_click.wav'],
    'tree_node': ['tree_node.wav'],
    'area_clear': ['area_clear.wav']
  };

  private constructor() {
    // Unlocks browser audio context on first user interaction
    const unlock = () => {
      if (!this.ctx) {
        this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
    };

    window.addEventListener('click', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true });
  }

  public static getInstance(): AudioManager {
    if (!AudioManager.instance) {
      AudioManager.instance = new AudioManager();
    }
    return AudioManager.instance;
  }

  public async preloadAudio(): Promise<void> {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const soundFiles = [
      'slash.wav',
      'blunt_hit.wav',
      'hit.wav',
      'critHit.wav',
      'crit_hit.wav',
      'fireball.wav',
      'arrow_shot.wav',
      'monster_hurt.wav',
      'monsterDeath.wav',
      'monster_death.wav',
      'playerHurt.wav',
      'player_hurt.wav',
      'coin.wav',
      'level_up.wav',
      'item_rare.wav',
      'item_unique.wav',
      'potion_drink.wav',
      'ui_click.wav',
      'tree_node.wav',
      'area_clear.wav'
    ];

    const loadPromises = soundFiles.map(async (filename) => {
      try {
        const res = await fetch(`/audio/${filename}`);
        if (!res.ok) return;
        const arrayBuf = await res.arrayBuffer();
        if (this.ctx) {
          const audioBuf = await this.ctx.decodeAudioData(arrayBuf);
          this.buffers.set(filename, audioBuf);
        }
      } catch (e) {
        // Soft fail if optional variant is missing
      }
    });

    await Promise.all(loadPromises);
  }

  public play(name: string, volumeScale: number = 1.0, pitchVariation: number = 0.0): void {
    if (this.isMuted) return;

    // Combat sound effects (spells, attacks, hits, hurts, deaths)
    const combatEffects = [
      'slash', 'hit', 'blunt_hit', 'crit_hit', 'fireball',
      'arrow_shot', 'monster_hurt', 'monster_death', 'player_hurt'
    ];
    if (this.isEffectsMuted && combatEffects.includes(name)) {
      return;
    }

    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    // Resolve aliases (supports both camelCase and snake_case)
    let targetBuffer: AudioBuffer | undefined = this.buffers.get(name);
    if (!targetBuffer && !name.endsWith('.wav')) {
      const candidates = this.soundAliases[name] || [`${name}.wav`];
      for (const cand of candidates) {
        if (this.buffers.has(cand)) {
          targetBuffer = this.buffers.get(cand);
          break;
        }
      }
    }

    if (!targetBuffer) return;

    try {
      const source = this.ctx.createBufferSource();
      source.buffer = targetBuffer;

      // Pitch variation for natural retro combat sound
      if (pitchVariation > 0) {
        const detune = (Math.random() * 2.0 - 1.0) * (pitchVariation * 100);
        source.playbackRate.value = Math.max(0.5, 1.0 + (detune / 1200));
      }

      const gain = this.ctx.createGain();
      gain.gain.value = Math.max(0.0, Math.min(1.0, this.soundVolume * volumeScale));

      source.connect(gain);
      gain.connect(this.ctx.destination);

      source.start(0);
    } catch (e) {
      console.warn(`[AudioManager] Failed to play ${name}:`, e);
    }
  }

  public setVolume(volume: number): void {
    this.soundVolume = Math.max(0.0, Math.min(1.0, volume));
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public toggleEffectsMute(): boolean {
    this.isEffectsMuted = !this.isEffectsMuted;
    return this.isEffectsMuted;
  }
}

export const audio = AudioManager.getInstance();
