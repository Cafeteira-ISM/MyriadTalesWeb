import { supabase } from './CloudSaveManager';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface LobbyRoom {
  id: string;
  name: string;
  host: string;
  hostId: string;
  act: number;
  players: number;
  maxPlayers: number;
  hasPassword?: boolean;
  password?: string;
  updatedAt: number;
}

export interface LobbyChatMessage {
  sender: string;
  text: string;
  time: string;
  color?: string;
}

export type RoomsUpdatedCallback = (rooms: LobbyRoom[]) => void;
export type ChatReceivedCallback = (message: LobbyChatMessage) => void;

export class LobbyNetworkManager {
  private static instance: LobbyNetworkManager | null = null;
  private channel: RealtimeChannel | null = null;

  private onRoomsUpdated: RoomsUpdatedCallback | null = null;
  private onChatReceived: ChatReceivedCallback | null = null;

  private activeRooms: Map<string, LobbyRoom> = new Map();
  private localHostRoom: LobbyRoom | null = null;
  private currentUserId: string = '';

  public static getInstance(): LobbyNetworkManager {
    if (!LobbyNetworkManager.instance) {
      LobbyNetworkManager.instance = new LobbyNetworkManager();
    }
    return LobbyNetworkManager.instance;
  }

  public init(
    userId: string,
    onRoomsUpdated: RoomsUpdatedCallback,
    onChatReceived: ChatReceivedCallback
  ): void {
    this.currentUserId = userId;
    this.onRoomsUpdated = onRoomsUpdated;
    this.onChatReceived = onChatReceived;

    if (!supabase) {
      console.warn('[LobbyNetwork] Supabase client is not available.');
      return;
    }

    if (this.channel) {
      this.channel.unsubscribe();
      this.channel = null;
    }

    // Join global lobby channel with Realtime Presence & Broadcast
    this.channel = supabase.channel('online_lobby', {
      config: {
        presence: {
          key: this.currentUserId
        }
      }
    });

    // 1. Presence Sync: Automatic room discovery while Host is online
    this.channel.on('presence', { event: 'sync' }, () => {
      if (!this.channel) return;
      const state = this.channel.presenceState<{ room?: LobbyRoom }>();
      const rooms: LobbyRoom[] = [];

      for (const key of Object.keys(state)) {
        const presences = state[key];
        if (presences && presences.length > 0) {
          const latest = presences[presences.length - 1];
          if (latest && latest.room) {
            rooms.push(latest.room);
          }
        }
      }

      this.activeRooms.clear();
      for (const r of rooms) {
        this.activeRooms.set(r.id, r);
      }

      if (this.onRoomsUpdated) {
        this.onRoomsUpdated(Array.from(this.activeRooms.values()));
      }
    });

    // 2. Chat Broadcast: Receive instant messages from all players
    this.channel.on('broadcast', { event: 'chat' }, (payload) => {
      if (payload && payload.payload) {
        const msg = payload.payload as LobbyChatMessage;
        if (this.onChatReceived) {
          this.onChatReceived(msg);
        }
      }
    });

    this.channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        // Track initial presence
        await this.syncPresence();
      }
    });
  }

  // Update presence payload (including room if host)
  private async syncPresence(): Promise<void> {
    if (!this.channel) return;
    try {
      await this.channel.track({
        userId: this.currentUserId,
        room: this.localHostRoom || undefined
      });
    } catch (e) {
      console.warn('[LobbyNetwork] Failed to track presence:', e);
    }
  }

  // Host creates or updates a room
  public async createOrUpdateRoom(room: LobbyRoom): Promise<void> {
    this.localHostRoom = room;
    await this.syncPresence();
  }

  // Host closes room or leaves
  public async closeRoom(): Promise<void> {
    if (!this.localHostRoom) return;
    this.localHostRoom = null;
    await this.syncPresence();
  }

  // Send chat message to all connected lobby users
  public async sendChatMessage(message: LobbyChatMessage): Promise<void> {
    if (!this.channel) return;
    try {
      await this.channel.send({
        type: 'broadcast',
        event: 'chat',
        payload: message
      });
    } catch (e) {
      console.warn('[LobbyNetwork] Failed to broadcast chat:', e);
    }
  }

  // Refresh rooms manually
  public refreshRooms(): void {
    if (this.onRoomsUpdated) {
      this.onRoomsUpdated(Array.from(this.activeRooms.values()));
    }
  }

  // Leave lobby (cleanup channel)
  public leaveLobby(): void {
    if (this.localHostRoom) {
      this.closeRoom();
    }
    if (this.channel) {
      this.channel.unsubscribe();
      this.channel = null;
    }
    this.activeRooms.clear();
    this.onRoomsUpdated = null;
    this.onChatReceived = null;
  }
}
