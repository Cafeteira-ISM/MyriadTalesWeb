import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_SUPABASE_ANON_KEY || '';

export const supabase: SupabaseClient | null = (supabaseUrl && supabaseAnonKey)
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export interface PlayerSaveData {
  userId: string;
  level: number;
  currentXp: number;
  nextLevelXp: number;
  gold: number;
  selectedClassIndex: number;
  selectedBloodlineIndex: number;
  selectedAscendancyIds: string[];
  materials: {
    ironScraps: number;
    arcaneDust: number;
    forgedIngot: number;
    voidCore: number;
  };
  playerMaterials: Record<string, number>;
  playerEquippedSkills: string[];
  allocatedPassiveNodes: string[];
  passivePointsAvailable: number;
  equipment: Record<string, any>;
  inventory: (any | null)[];
  unlockedWaypoints: string[];
  currentZoneId: string;
  savedAt: number;
}

export class CloudSaveManager {
  private static readonly LOCAL_STORAGE_KEY = 'myriad_tales_player_save';
  private static readonly USER_ID_KEY = 'myriad_tales_user_id';
  private static isSaving: boolean = false;
  private static isLoading: boolean = false;

  public static getOrCreateUserId(): string {
    let id = localStorage.getItem(this.USER_ID_KEY);
    if (!id) {
      id = 'user_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now().toString(36);
      localStorage.setItem(this.USER_ID_KEY, id);
    }
    return id;
  }

  public static saveToLocalStorage(data: PlayerSaveData): void {
    try {
      localStorage.setItem(this.LOCAL_STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  }

  public static loadFromLocalStorage(): PlayerSaveData | null {
    try {
      const raw = localStorage.getItem(this.LOCAL_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as PlayerSaveData;
    } catch (e) {
      console.warn('Failed to parse localStorage save:', e);
      return null;
    }
  }

  public static async saveToCloud(data: PlayerSaveData): Promise<boolean> {
    this.saveToLocalStorage(data);

    if (!supabase) {
      return false;
    }

    if (this.isSaving) {
      return false;
    }

    this.isSaving = true;
    try {
      const { error } = await supabase
        .from('player_saves')
        .upsert(
          {
            user_id: data.userId,
            save_data: data,
            client_version: '1.0.0',
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Supabase cloud save error:', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Unexpected error during cloud save:', err);
      return false;
    } finally {
      this.isSaving = false;
    }
  }

  public static async loadFromCloud(userId: string): Promise<PlayerSaveData | null> {
    const localSave = this.loadFromLocalStorage();

    if (!supabase) {
      return localSave;
    }

    if (this.isLoading) {
      return localSave;
    }

    this.isLoading = true;
    try {
      const { data, error } = await supabase
        .from('player_saves')
        .select('save_data')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.warn('Supabase cloud load error, falling back to local save:', error.message);
        return localSave;
      }

      if (data && data.save_data) {
        const cloudSave = data.save_data as PlayerSaveData;
        if (!localSave || (cloudSave.savedAt && cloudSave.savedAt >= (localSave.savedAt || 0))) {
          this.saveToLocalStorage(cloudSave);
          return cloudSave;
        }
      }
      return localSave;
    } catch (err) {
      console.warn('Error loading save from cloud, using local fallback:', err);
      return localSave;
    } finally {
      this.isLoading = false;
    }
  }
}
