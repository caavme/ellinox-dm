// Custom hook for managing game socket connection

import { useEffect, useRef, useState, useCallback } from 'react';
import SocketService from '../services/socket';
import { GameState, GameMessage } from '../types/game';
import toast from 'react-hot-toast';

export interface UseGameSocketReturn {
    connected: boolean;
    gameState: GameState | null;
    messages: GameMessage[];
    joinCampaign: (playerId: string, campaignName: string, playerName: string) => void;
    sendAction: (action: string) => void;
    addMessage: (message: Omit<GameMessage, 'id'>) => void;
    clearMessages: () => void;
    socket: any; // Add socket reference for compatibility
}

const useGameSocket = (): UseGameSocketReturn => {
    const [connected, setConnected] = useState(false);
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [messages, setMessages] = useState<GameMessage[]>([]);
    const [currentCampaign, setCurrentCampaign] = useState<string | null>(null);
    const [currentPlayerId, setCurrentPlayerId] = useState<string | null>(null);
    const [socketInitialized, setSocketInitialized] = useState(false);

    // Use refs to avoid dependency issues
    const gameStateRef = useRef<GameState | null>(null);
    
    // Update ref when gameState changes
    useEffect(() => {
        gameStateRef.current = gameState;
    }, [gameState]);

    const addMessage = useCallback((message: Omit<GameMessage, 'id'>) => {
        const newMessage: GameMessage = {
            ...message,
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        };

        setMessages(prev => [...prev, newMessage]);
    }, []);

    const addSystemMessage = useCallback((content: string) => {
        addMessage({
            type: 'system',
            content,
            timestamp: new Date().toISOString(),
        });
    }, [addMessage]);

    // Initialize socket only once
    useEffect(() => {
        if (socketInitialized) return;

        const initSocket = async () => {
            try {
                console.log('🔌 Initializing socket connection...');
                await SocketService.connect();
                setConnected(true);
                setSocketInitialized(true);

                // Setup event listeners
                SocketService.on('connected', () => {
                    console.log('🔌 Socket connected successfully');
                    setConnected(true);
                });

                SocketService.on('disconnect', () => {
                    console.log('🔌 Socket disconnected');
                    setConnected(false);
                });

                SocketService.on('error', (data) => {
                    console.error('🔌 Socket error:', data);
                    toast.error(data.message);
                });

                SocketService.on('campaign_joined', (data) => {
                    console.log('🔌 Campaign joined:', data.campaign_name);
                    setGameState(data.game_state);
                    addSystemMessage(`Joined campaign: ${data.campaign_name}`);
                });

                SocketService.on('player_joined', (data) => {
                    console.log('🔌 Player joined:', data.player_name);
                    addSystemMessage(`${data.player_name} joined the campaign`);
                });

                SocketService.on('player_left', (data) => {
                    console.log('🔌 Player left:', data.player_name);
                    addSystemMessage(`${data.player_name} left the campaign`);
                });

                SocketService.on('action_response', (data) => {
                    console.log('🔌 Action response received');
                    addMessage({
                        type: 'action',
                        player_id: data.player_id,
                        player_name: data.player_name,
                        content: data.action,
                        timestamp: data.timestamp,
                    });

                    addMessage({
                        type: 'dm_response',
                        content: data.dm_response,
                        timestamp: data.timestamp,
                    });

                    if (data.game_state) {
                        setGameState(data.game_state);
                    }
                });

                SocketService.on('combat_started', (data) => {
                    console.log('🔌 Combat started');
                    addMessage({
                        type: 'combat',
                        content: `Combat started! ${data.encounter_description}`,
                        timestamp: new Date().toISOString(),
                    });
                });

                SocketService.on('turn_changed', (data) => {
                    console.log('🔌 Turn changed');
                    addMessage({
                        type: 'combat',
                        content: data.turn_info,
                        timestamp: new Date().toISOString(),
                    });
                });

                SocketService.on('combat_ended', () => {
                    console.log('🔌 Combat ended');
                    addMessage({
                        type: 'combat',
                        content: 'Combat has ended!',
                        timestamp: new Date().toISOString(),
                    });
                });

                SocketService.on('dice_roll', (data) => {
                    console.log('🔌 Dice roll received');
                    // Use ref to get current gameState without causing re-renders
                    const currentGameState = gameStateRef.current;
                    const playerName = currentGameState?.players.find(p => p.id === data.player_id)?.name || 'Someone';

                    let rollText = `🎲 ${playerName} rolled ${data.dice}: `;
                    if (data.rolls.length > 0) {
                        rollText += `[${data.rolls.join(', ')}]`;
                        if (data.modifier !== 0) {
                            rollText += ` ${data.modifier >= 0 ? '+' : ''}${data.modifier}`;
                        }
                    }
                    rollText += ` = ${data.total}`;

                    if (data.critical) rollText += ' 🎯 CRITICAL!';
                    if (data.fumble) rollText += ' 💥 FUMBLE!';

                    addMessage({
                        type: 'dice_roll',
                        player_id: data.player_id,
                        content: rollText,
                        timestamp: data.timestamp,
                        data: data,
                    });
                });

                console.log('🔌 Socket initialization complete');

            } catch (error) {
                console.error('🔌 Failed to connect to server:', error);
                toast.error('Failed to connect to server');
                setConnected(false);
            }
        };

        initSocket();

        // Cleanup only on unmount
        return () => {
            console.log('🔌 Cleaning up socket connection...');
            SocketService.disconnect();
            setConnected(false);
            setSocketInitialized(false);
        };
    }, [socketInitialized, addMessage, addSystemMessage]); // Removed gameState dependency

    const joinCampaign = useCallback((playerId: string, campaignName: string, playerName: string) => {
        console.log('🔌 Joining campaign:', campaignName);
        setCurrentPlayerId(playerId);
        setCurrentCampaign(campaignName);
        SocketService.joinCampaign(playerId, campaignName, playerName);
    }, []);

    const sendAction = useCallback((action: string) => {
        if (currentPlayerId && currentCampaign) {
            console.log('🔌 Sending action:', action);
            SocketService.sendPlayerAction(currentPlayerId, currentCampaign, action);
        } else {
            console.warn('🔌 Cannot send action: missing playerId or campaign');
        }
    }, [currentPlayerId, currentCampaign]);

    const clearMessages = useCallback(() => {
        setMessages([]);
    }, []);

    return {
        connected,
        gameState,
        messages,
        joinCampaign,
        sendAction,
        addMessage,
        clearMessages,
        socket: SocketService,
    };
};

// Export both named and default exports for compatibility
export { useGameSocket };
export default useGameSocket;