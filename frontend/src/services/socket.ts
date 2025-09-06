// WebSocket service for real-time communication

import { io, Socket } from 'socket.io-client';
import { GameState, DiceRoll, GameMessage } from '../types/game';

export interface SocketEvents {
    // Connection events
    connected: (data: { socket_id: string }) => void;
    error: (data: { message: string }) => void;

    // Campaign events
    campaign_joined: (data: { campaign_name: string; player_id: string; game_state: GameState }) => void;
    player_joined: (data: { player_id: string; player_name: string }) => void;
    player_left: (data: { player_id: string; player_name: string }) => void;

    // Game events
    action_response: (data: {
        player_id: string;
        player_name: string;
        action: string;
        dm_response: string;
        timestamp: string;
        game_state: GameState;
    }) => void;

    // Combat events
    combat_started: (data: {
        encounter_description: string;
        initiative_order: [string, number][];
        current_turn: string;
        round: number;
    }) => void;
    turn_changed: (data: {
        turn_info: string;
        current_turn: string;
        round: number;
    }) => void;
    combat_ended: (data: {}) => void;

    // Character events
    character_created: (data: { character: any }) => void;

    // Dice events
    dice_roll: (data: DiceRoll) => void;
}

class SocketService {
    private socket: Socket | null = null;
    private eventHandlers: Partial<SocketEvents> = {};

    connect(url?: string): Promise<void> {
        // Auto-detect server URL if not provided
        if (!url) {
            // Check if we're accessing through the proxy domain
            const currentHost = window.location.hostname;
            if (currentHost === 'ednd.caav.me') {
                // Use the backend proxy domain for the API
                url = `${window.location.protocol}//srv.ednd.caav.me`;
            } else {
                // Use localhost for local development
                url = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
            }
        }

        return new Promise((resolve, reject) => {
            console.log(`🔌 Connecting to server at: ${url}`);
            
            this.socket = io(url, {
                transports: ['polling'], // Force polling for reverse proxy compatibility
                timeout: 30000, // Increase timeout for proxy
                forceNew: true,
                reconnection: true,
                reconnectionAttempts: 10,
                reconnectionDelay: 2000,
                // Add these for reverse proxy
                upgrade: false, // Disable websocket upgrade
                rememberUpgrade: false,
            });

            this.socket.on('connect', () => {
                console.log('🔌 Connected to server via polling through proxy');
                resolve();
            });

            this.socket.on('connect_error', (error) => {
                console.error('❌ Connection error:', error);
                reject(error);
            });

            this.socket.on('disconnect', (reason) => {
                console.log('🔌 Disconnected:', reason);
            });

            this.setupEventListeners();
        });
    }

    disconnect(): void {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }

    private setupEventListeners(): void {
        if (!this.socket) return;

        // Connection events
        this.socket.on('connected', (data) => {
            this.eventHandlers.connected?.(data);
        });

        this.socket.on('error', (data) => {
            this.eventHandlers.error?.(data);
        });

        // Campaign events
        this.socket.on('campaign_joined', (data) => {
            this.eventHandlers.campaign_joined?.(data);
        });

        this.socket.on('player_joined', (data) => {
            this.eventHandlers.player_joined?.(data);
        });

        this.socket.on('player_left', (data) => {
            this.eventHandlers.player_left?.(data);
        });

        // Game events
        this.socket.on('action_response', (data) => {
            this.eventHandlers.action_response?.(data);
        });

        // Combat events
        this.socket.on('combat_started', (data) => {
            this.eventHandlers.combat_started?.(data);
        });

        this.socket.on('turn_changed', (data) => {
            this.eventHandlers.turn_changed?.(data);
        });

        this.socket.on('combat_ended', (data) => {
            this.eventHandlers.combat_ended?.(data);
        });

        // Character events
        this.socket.on('character_created', (data) => {
            this.eventHandlers.character_created?.(data);
        });

        // Dice events
        this.socket.on('dice_roll', (data) => {
            this.eventHandlers.dice_roll?.(data);
        });
    }

    // Event handler management
    on<K extends keyof SocketEvents>(event: K, handler: SocketEvents[K]): void {
        this.eventHandlers[event] = handler;
    }

    off<K extends keyof SocketEvents>(event: K): void {
        delete this.eventHandlers[event];
    }

    // Emit events
    joinCampaign(playerId: string, campaignName: string, playerName: string): void {
        this.socket?.emit('join_campaign', {
            player_id: playerId,
            campaign_name: campaignName,
            player_name: playerName,
        });
    }

    leaveCampaign(playerId: string, campaignName: string): void {
        this.socket?.emit('leave_campaign', {
            player_id: playerId,
            campaign_name: campaignName,
        });
    }

    sendPlayerAction(playerId: string, campaignName: string, action: string): void {
        this.socket?.emit('player_action', {
            player_id: playerId,
            campaign_name: campaignName,
            action,
        });
    }

    startCombat(campaignName: string): void {
        this.socket?.emit('start_combat', {
            campaign_name: campaignName,
        });
    }

    nextTurn(campaignName: string): void {
        this.socket?.emit('next_turn', {
            campaign_name: campaignName,
        });
    }

    endCombat(campaignName: string): void {
        this.socket?.emit('end_combat', {
            campaign_name: campaignName,
        });
    }

    isConnected(): boolean {
        return this.socket?.connected || false;
    }
}

export default new SocketService();