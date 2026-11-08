import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { GAME_VERSION } from './version';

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
  allocatedDestinyPerks?: string[];
  destinyPointsAvailable?: number;
  fragmentsUnlocked?: number;
  worldTier?: number;
  materials: {
    ironScraps: number;
    arcaneDust: number;
    forgedIngot: number;
    voidCore: number;
  };
  playerMaterials: Record<string, number>;
  playerEquippedSkills: string[];
  playerSkillLevels?: Record<string, number>;
  skillPointsAvailable?: number;
  allocatedPassiveNodes: string[];
  passivePointsAvailable: number;
  equipment: Record<string, any>;
  inventory: (any | null)[];
  unlockedWaypoints: string[];
  clearedWaypoints?: string[];
  currentZoneId: string;
  savedAt: number;
}

export interface CharacterSaveData {
  id: string;
  name: string;
  characterClassIndex: number;
  level: number;
  currentZoneId: string;
  currentXp: number;
  nextLevelXp: number;
  gold: number;
  selectedBloodlineIndex: number;
  selectedAscendancyIds: string[];
  allocatedDestinyPerks?: string[];
  destinyPointsAvailable?: number;
  fragmentsUnlocked?: number;
  worldTier?: number;
  materials: {
    ironScraps: number;
    arcaneDust: number;
    forgedIngot: number;
    voidCore: number;
  };
  playerMaterials: Record<string, number>;
  playerEquippedSkills: string[];
  playerSkillLevels?: Record<string, number>;
  skillPointsAvailable?: number;
  allocatedPassiveNodes: string[];
  passivePointsAvailable: number;
  equipment: Record<string, any>;
  inventory: (any | null)[];
  unlockedWaypoints: string[];
  clearedWaypoints?: string[];
  createdAt: number;
  lastPlayedAt: number;
}

export type UserRole = 'admin' | 'vip' | 'user';

export interface AccountSaveData {
  userId: string;
  role?: UserRole;
  characters: CharacterSaveData[];
  activeCharacterId?: string;
  updatedAt: number;
}

export class CloudSaveManager {
  private static readonly LOCAL_STORAGE_KEY = 'myriad_tales_player_save';
  private static readonly ACCOUNT_STORAGE_KEY = 'myriad_tales_account_save';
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

  public static saveAccountToLocal(account: AccountSaveData): void {
    try {
      localStorage.setItem(this.ACCOUNT_STORAGE_KEY + '_' + account.userId, JSON.stringify(account));
    } catch (e) {
      console.warn('Failed to save account to localStorage:', e);
    }
  }

  public static loadAccountFromLocal(userId: string): AccountSaveData | null {
    try {
      const raw = localStorage.getItem(this.ACCOUNT_STORAGE_KEY + '_' + userId);
      if (!raw) return null;
      return JSON.parse(raw) as AccountSaveData;
    } catch (e) {
      console.warn('Failed to parse local account save:', e);
      return null;
    }
  }

  public static async loadAccount(userId: string): Promise<AccountSaveData> {
    const local = this.loadAccountFromLocal(userId);

    if (!supabase) {
      return local || { userId, characters: [], updatedAt: Date.now() };
    }

    try {
      const { data, error } = await supabase
        .from('player_saves')
        .select('save_data')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.warn('Supabase load account error, using local:', error.message);
        return local || { userId, characters: [], updatedAt: Date.now() };
      }

      if (data && data.save_data) {
        const payload = data.save_data as any;
        // Check if payload has multi-character schema
        if (Array.isArray(payload.characters)) {
          const cloudAccount = payload as AccountSaveData;
          if (!cloudAccount.role) cloudAccount.role = 'user';
          this.saveAccountToLocal(cloudAccount);
          return cloudAccount;
        } else if (payload.userId) {
          // Migration from single-character save to characters array
          const legacyChar: CharacterSaveData = {
            id: 'char_' + Date.now().toString(36),
            name: 'Hero',
            characterClassIndex: payload.selectedClassIndex ?? 0,
            level: payload.level ?? 1,
            currentZoneId: payload.currentZoneId ?? 'act1_stage1',
            currentXp: payload.currentXp ?? 0,
            nextLevelXp: payload.nextLevelXp ?? 100,
            gold: payload.gold ?? 0,
            selectedBloodlineIndex: payload.selectedBloodlineIndex ?? 0,
            selectedAscendancyIds: payload.selectedAscendancyIds ?? [],
            materials: payload.materials ?? { ironScraps: 0, arcaneDust: 0, forgedIngot: 0, voidCore: 0 },
            playerMaterials: payload.playerMaterials ?? {},
            playerEquippedSkills: payload.playerEquippedSkills ?? [],
            playerSkillLevels: payload.playerSkillLevels ?? {},
            skillPointsAvailable: payload.skillPointsAvailable ?? 0,
            allocatedPassiveNodes: payload.allocatedPassiveNodes ?? [],
            passivePointsAvailable: payload.passivePointsAvailable ?? 0,
            equipment: payload.equipment ?? {},
            inventory: payload.inventory ?? [],
            unlockedWaypoints: payload.unlockedWaypoints ?? ['act1_stage1'],
            clearedWaypoints: payload.clearedWaypoints ?? [],
            createdAt: payload.savedAt || Date.now(),
            lastPlayedAt: payload.savedAt || Date.now()
          };
          const migratedAccount: AccountSaveData = {
            userId,
            role: (payload.role as UserRole) || 'user',
            characters: [legacyChar],
            activeCharacterId: legacyChar.id,
            updatedAt: Date.now()
          };
          await this.saveAccount(migratedAccount);
          return migratedAccount;
        }
      }
      return local || { userId, role: 'user', characters: [], updatedAt: Date.now() };
    } catch (err) {
      console.warn('Error loading account from cloud:', err);
      return local || { userId, role: 'user', characters: [], updatedAt: Date.now() };
    }
  }

  public static async saveAccount(account: AccountSaveData): Promise<boolean> {
    account.updatedAt = Date.now();
    this.saveAccountToLocal(account);

    if (!supabase) return false;
    if (this.isSaving) return false;

    this.isSaving = true;
    try {
      const { error } = await supabase
        .from('player_saves')
        .upsert(
          {
            user_id: account.userId,
            save_data: account,
            client_version: GAME_VERSION,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Supabase save account error:', error.message);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Unexpected error saving account to Supabase:', err);
      return false;
    } finally {
      this.isSaving = false;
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
            client_version: GAME_VERSION,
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

  public static async signUp(email: string, password: string): Promise<{ success: boolean; message?: string; user?: any }> {
    if (!supabase) return { success: false, message: 'Database client offline.' };
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) {
        return { success: false, message: error.message };
      }
      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Failed to register account.' };
    }
  }

  public static async signIn(email: string, password: string): Promise<{ success: boolean; message?: string; user?: any }> {
    if (!supabase) return { success: false, message: 'Database client offline.' };
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return { success: false, message: error.message };
      }
      if (data.user) {
        localStorage.setItem(this.USER_ID_KEY, data.user.id);
      }
      return { success: true, user: data.user };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Failed to sign in.' };
    }
  }

  public static async signOut(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
  }

  public static async getCurrentSessionUser(): Promise<any | null> {
    if (!supabase) return null;
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session && data.session.user) {
        localStorage.setItem(this.USER_ID_KEY, data.session.user.id);
        return data.session.user;
      }
      return null;
    } catch {
      return null;
    }
  }
}
