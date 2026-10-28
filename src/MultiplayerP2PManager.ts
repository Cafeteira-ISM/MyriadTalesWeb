import { supabase } from './CloudSaveManager';
import type { RealtimeChannel } from '@supabase/supabase-js';

export interface PeerPlayerState {
  id: string;
  name: string;
  classIndex: number;
  level: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facingLeft: boolean;
  state: string;
  animTimer: number;
  zoneId?: string;
}

export interface PeerMonsterState {
  idx: number;
  id: string;
  name: string;
  prefix: string;
  tier: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  barrierHp?: number;
  maxBarrierHp?: number;
  scale?: number;
  state: 'Idle' | 'Walk' | 'Attack01' | 'Attack02' | 'Attack03' | 'Hurt' | 'Death';
  facingLeft: boolean;
  affixes?: string[];
  isMiniBoss?: boolean;
  isBoss?: boolean;
}

export type NetworkPacket = 
  | { type: 'player_sync'; player: PeerPlayerState }
  | { type: 'skill_cast'; peerId: string; skillId: string; x: number; y: number; targetX: number; targetY: number }
  | { type: 'monster_sync'; monsters: PeerMonsterState[]; act: number; zoneId: string }
  | { type: 'monster_damage'; monsterIdx: number; damage: number; attackerPeerId: string; zoneId: string }
  | { type: 'kill_reward'; xp: number; gold: number; zoneId: string; isMiniBoss: boolean; isBoss: boolean }
  | { type: 'drop_awarded'; peerId: string; item: any };

export class MultiplayerP2PManager {
  private static instance: MultiplayerP2PManager | null = null;
  private signalChannel: RealtimeChannel | null = null;
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private dataChannels: Map<string, RTCDataChannel> = new Map();

  public isHost: boolean = false;
  public roomId: string = '';
  public localPeerId: string = '';
  public hostPeerId: string = '';
  public remotePlayers: Map<string, PeerPlayerState> = new Map();

  // Callbacks
  public onPeerJoined?: (peerId: string) => void;
  public onPeerLeft?: (peerId: string) => void;
  public onPacketReceived?: (packet: NetworkPacket, fromPeerId: string) => void;

  private iceServers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ];

  public static getInstance(): MultiplayerP2PManager {
    if (!MultiplayerP2PManager.instance) {
      MultiplayerP2PManager.instance = new MultiplayerP2PManager();
    }
    return MultiplayerP2PManager.instance;
  }

  // Initialize room networking session
  public initSession(roomId: string, localPeerId: string, isHost: boolean, targetHostId?: string): void {
    this.cleanup();
    this.roomId = roomId;
    this.localPeerId = localPeerId;
    this.isHost = isHost;
    this.hostPeerId = isHost ? localPeerId : (targetHostId || '');

    if (!supabase) return;

    this.signalChannel = supabase.channel(`p2p_room_${roomId}`);

    // Listen for WebRTC signaling messages
    this.signalChannel.on('broadcast', { event: 'signal' }, async (payload) => {
      const data = payload.payload;
      if (!data) return;

      // Host accepts signals intended for its localPeerId or generic 'host'
      const isTarget = this.isHost
        ? (data.targetPeerId === this.localPeerId || data.targetPeerId === 'host')
        : (data.targetPeerId === this.localPeerId);

      if (!isTarget) return;

      if (data.type === 'offer') {
        await this.handleReceiveOffer(data.senderPeerId, data.sdp);
      } else if (data.type === 'answer') {
        await this.handleReceiveAnswer(data.senderPeerId, data.sdp);
      } else if (data.type === 'candidate') {
        await this.handleReceiveCandidate(data.senderPeerId, data.candidate);
      }
    });

    // Listen for fallback game broadcast packets (ensures multiplayer sync even across strict NATs)
    this.signalChannel.on('broadcast', { event: 'game_packet' }, (payload) => {
      const { packet, senderPeerId } = payload.payload || {};
      if (!packet || senderPeerId === this.localPeerId) return;

      if (packet.type === 'player_sync') {
        this.remotePlayers.set(packet.player.id, packet.player);
      }
      if (this.onPacketReceived) {
        this.onPacketReceived(packet, senderPeerId);
      }
    });

    this.signalChannel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED' && !this.isHost) {
        // Client requests connection to host
        await this.initiateConnectionToHost();
      }
    });
  }

  // Client creates offer to connect to Host
  private async initiateConnectionToHost(): Promise<void> {
    const pc = this.createPeerConnection(this.hostPeerId || 'host');
    const dc = pc.createDataChannel('game_stream', { ordered: false, maxRetransmits: 0 }); // Unreliable for speed
    this.setupDataChannel(this.hostPeerId || 'host', dc);

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    this.sendSignal({
      type: 'offer',
      senderPeerId: this.localPeerId,
      targetPeerId: this.hostPeerId || 'host',
      sdp: offer
    });
  }

  // Handle incoming offer (Host side)
  private async handleReceiveOffer(senderPeerId: string, sdp: RTCSessionDescriptionInit): Promise<void> {
    const pc = this.createPeerConnection(senderPeerId);
    pc.ondatachannel = (event) => {
      this.setupDataChannel(senderPeerId, event.channel);
    };

    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    this.sendSignal({
      type: 'answer',
      senderPeerId: this.localPeerId,
      targetPeerId: senderPeerId,
      sdp: answer
    });
  }

  // Handle incoming answer (Client side)
  private async handleReceiveAnswer(senderPeerId: string, sdp: RTCSessionDescriptionInit): Promise<void> {
    const pc = this.peerConnections.get(this.hostPeerId || 'host') || this.peerConnections.get(senderPeerId);
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    }
  }

  // Handle ICE Candidates
  private async handleReceiveCandidate(senderPeerId: string, candidate: RTCIceCandidateInit): Promise<void> {
    const pc = this.peerConnections.get(this.isHost ? senderPeerId : (this.hostPeerId || 'host'));
    if (pc && candidate) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        // Ignore candidate race errors
      }
    }
  }

  private createPeerConnection(peerKey: string): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.sendSignal({
          type: 'candidate',
          senderPeerId: this.localPeerId,
          targetPeerId: this.isHost ? peerKey : (this.hostPeerId || 'host'),
          candidate: event.candidate.toJSON()
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        this.handlePeerDisconnected(peerKey);
      }
    };

    this.peerConnections.set(peerKey, pc);
    return pc;
  }

  private setupDataChannel(peerKey: string, dc: RTCDataChannel): void {
    dc.onopen = () => {
      if (this.onPeerJoined) this.onPeerJoined(peerKey);
    };

    dc.onclose = () => {
      this.handlePeerDisconnected(peerKey);
    };

    dc.onmessage = (event) => {
      try {
        const packet: NetworkPacket = JSON.parse(event.data);
        if (packet.type === 'player_sync') {
          this.remotePlayers.set(packet.player.id, packet.player);
        }
        if (this.onPacketReceived) {
          this.onPacketReceived(packet, peerKey);
        }
      } catch (e) {
        // Ignore corrupted packets
      }
    };

    this.dataChannels.set(peerKey, dc);
  }

  private handlePeerDisconnected(peerKey: string): void {
    this.peerConnections.delete(peerKey);
    this.dataChannels.delete(peerKey);
    this.remotePlayers.delete(peerKey);
    if (this.onPeerLeft) this.onPeerLeft(peerKey);
  }

  private sendSignal(payload: any): void {
    if (!this.signalChannel) return;
    this.signalChannel.send({
      type: 'broadcast',
      event: 'signal',
      payload
    });
  }

  // Broadcast packet to connected peers (WebRTC DataChannel + Realtime fallback)
  public broadcastPacket(packet: NetworkPacket): void {
    let sentViaDataChannel = false;
    const raw = JSON.stringify(packet);

    for (const dc of this.dataChannels.values()) {
      if (dc.readyState === 'open') {
        dc.send(raw);
        sentViaDataChannel = true;
      }
    }

    // If DataChannel is still handshaking or blocked by strict NAT, fallback via Supabase Broadcast
    if (!sentViaDataChannel && this.signalChannel) {
      this.signalChannel.send({
        type: 'broadcast',
        event: 'game_packet',
        payload: {
          packet,
          senderPeerId: this.localPeerId
        }
      });
    }
  }

  // Cleanup session
  public cleanup(): void {
    for (const dc of this.dataChannels.values()) {
      try { dc.close(); } catch (_) {}
    }
    for (const pc of this.peerConnections.values()) {
      try { pc.close(); } catch (_) {}
    }
    this.dataChannels.clear();
    this.peerConnections.clear();
    this.remotePlayers.clear();

    if (this.signalChannel) {
      this.signalChannel.unsubscribe();
      this.signalChannel = null;
    }
    this.roomId = '';
    this.hostPeerId = '';
    this.isHost = false;
  }
}
