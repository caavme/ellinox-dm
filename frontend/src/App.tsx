// Main application component

import React, { useState, useEffect } from 'react';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import { CssBaseline, Box } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import { AnimatePresence } from 'framer-motion';

import { GameState, GameMessage } from './types/game';
import GameBoard from './components/GameBoard';
import CampaignLobby from './components/CampaignLobby';
import SocketService from './services/socket';
import ApiService from './services/api';
import toast from 'react-hot-toast';

const darkTheme = createTheme({
    palette: {
        mode: 'dark',
        primary: {
            main: '#2196f3',
        },
        secondary: {
            main: '#ff9800',
        },
        success: {
            main: '#4caf50',
        },
        error: {
            main: '#f44336',
        },
        warning: {
            main: '#ff9800',
        },
        background: {
            default: 'transparent',
            paper: 'rgba(0, 0, 0, 0.7)',
        },
    },
    typography: {
        fontFamily: '"Segoe UI", "Roboto", "Arial", sans-serif',
    },
    components: {
        MuiCard: {
            styleOverrides: {
                root: {
                    backdropFilter: 'blur(10px)',
                },
            },
        },
        MuiPaper: {
            styleOverrides: {
                root: {
                    backgroundImage: 'none',
                },
            },
        },
    },
});

const App: React.FC = () => {
    // Game state
    const [gameState, setGameState] = useState<GameState | null>(null);
    const [playerId, setPlayerId] = useState<string | null>(null);
    const [playerName, setPlayerName] = useState<string | null>(null);
    const [campaignName, setCampaignName] = useState<string | null>(null);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(false);

    // Messages for the chat
    const [messages, setMessages] = useState<GameMessage[]>([]);
    const [pendingAction, setPendingAction] = useState<string | null>(null);

    // Scroll to top on app load
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // Scroll to top when switching between lobby and game
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [gameState?.campaign_name]);

    // Scroll to top when loading states change
    useEffect(() => {
        if (!loading) {
            window.scrollTo(0, 0);
        }
    }, [loading]);

    // Initialize socket connection
    useEffect(() => {
        const initializeSocket = async () => {
            try {
                console.log('🔌 App.tsx: Initializing socket connection...');
                await SocketService.connect();
                setConnected(true);
                setupSocketListeners();
                console.log('🔌 App.tsx: Socket connection successful');
            } catch (error) {
                console.error('🔌 App.tsx: Failed to connect to server:', error);
                toast.error('Failed to connect to server');
            }
        };

        initializeSocket();

        return () => {
            console.log('🔌 App.tsx: Cleaning up socket connection...');
            SocketService.disconnect();
        };
    }, []); // Only run once on mount

    const setupSocketListeners = () => {
        console.log('🔌 App.tsx: Setting up socket listeners...');

        // Connection events
        SocketService.on('connected', (data) => {
            console.log('🔌 App.tsx: Connected to server:', data.socket_id);
            setConnected(true);
        });

        SocketService.on('disconnect', () => {
            console.log('🔌 App.tsx: Disconnected from server');
            setConnected(false);
        });

        SocketService.on('error', (data) => {
            console.error('🔌 App.tsx: Socket error:', data);
            toast.error(data.message);
        });

        // Campaign events
        SocketService.on('campaign_joined', (data) => {
            console.log('🔌 App.tsx: Joined campaign successfully:', data);
            setGameState(data.game_state);
            addSystemMessage(`Joined campaign: ${data.campaign_name}`);
            toast.success(`Joined ${data.campaign_name}!`);
        });

        SocketService.on('player_joined', (data) => {
            console.log('🔌 App.tsx: Player joined:', data.player_name);
            addSystemMessage(`${data.player_name} joined the campaign`);
            refreshGameState();
        });

        SocketService.on('player_left', (data) => {
            console.log('🔌 App.tsx: Player left:', data.player_name);
            addSystemMessage(`${data.player_name} left the campaign`);
            refreshGameState();
        });

        // Game events
        SocketService.on('action_response', (data) => {
            console.log('🔌 App.tsx: Received action_response:', data);
            
            // Clear pending action
            setPendingAction(null);
            
            // Add player action message
            addMessage({
                type: 'action',
                player_id: data.player_id,
                player_name: data.player_name,
                content: data.action,
                timestamp: data.timestamp,
            });

            // Add DM response message
            addMessage({
                type: 'dm_response',
                content: data.dm_response,
                timestamp: data.timestamp,
            });

            console.log('🔌 App.tsx: Added messages to chat');

            // Update game state
            if (data.game_state) {
                setGameState(data.game_state);
            }
        });

        // Combat events
        SocketService.on('combat_started', (data) => {
            console.log('🔌 App.tsx: Combat started');
            addCombatMessage(`Combat started! ${data.encounter_description}`);
            addCombatMessage(`Initiative order: ${data.initiative_order.map(([name, init]) => `${name} (${init})`).join(', ')}`);
            refreshGameState();
        });

        SocketService.on('turn_changed', (data) => {
            console.log('🔌 App.tsx: Turn changed');
            addCombatMessage(`${data.turn_info}`);
            refreshGameState();
        });

        SocketService.on('combat_ended', () => {
            console.log('🔌 App.tsx: Combat ended');
            addCombatMessage('Combat has ended!');
            refreshGameState();
        });

        // Character events
        SocketService.on('character_created', (data) => {
            console.log('🔌 App.tsx: Character created');
            addSystemMessage(`New character created: ${data.character.name}`);
            refreshGameState();
        });

        // Dice events
        SocketService.on('dice_roll', (data) => {
            console.log('🔌 App.tsx: Dice roll received');
            // This will be handled by GameBoard component through onAddMessage
        });

        console.log('🔌 App.tsx: Socket listeners setup complete');
    };

    const refreshGameState = async () => {
        if (!campaignName) return;

        try {
            const newGameState = await ApiService.getCampaignState(campaignName);
            setGameState(newGameState);
        } catch (error) {
            console.error('Error refreshing game state:', error);
        }
    };

    const addMessage = (message: Omit<GameMessage, 'id'>) => {
        const newMessage: GameMessage = {
            ...message,
            id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        };

        console.log('🔌 App.tsx: Adding message:', newMessage);
        setMessages(prev => {
            const updated = [...prev, newMessage];
            console.log('🔌 App.tsx: Messages array now has:', updated.length, 'messages');
            return updated;
        });
    };

    const addSystemMessage = (content: string) => {
        addMessage({
            type: 'system',
            content,
            timestamp: new Date().toISOString(),
        });
    };

    const addCombatMessage = (content: string) => {
        addMessage({
            type: 'combat',
            content,
            timestamp: new Date().toISOString(),
        });
    };

    const handleJoinCampaign = async (campaign: string, player: string, id: string) => {
        setLoading(true);
        try {
            console.log('🔌 App.tsx: Joining campaign:', { campaign, player, id });
            setPlayerId(id);
            setPlayerName(player);
            setCampaignName(campaign);

            // Join campaign via socket
            SocketService.joinCampaign(id, campaign, player);

            // Load initial game state
            const initialGameState = await ApiService.getCampaignState(campaign);
            setGameState(initialGameState);

        } catch (error) {
            console.error('Error joining campaign:', error);
            toast.error('Failed to join campaign');
        } finally {
            setLoading(false);
        }
    };

    const handlePlayerAction = (action: string) => {
        console.log('🔌 App.tsx: Handling player action:', action);
        if (!playerId || !campaignName) {
            console.log('🔌 App.tsx: Missing playerId or campaignName:', { playerId, campaignName });
            return;
        }

        console.log('🔌 App.tsx: Sending action via socket:', { playerId, campaignName, action });
        
        // Set pending action
        setPendingAction(action);
        
        // Send via socket
        SocketService.sendPlayerAction(playerId, campaignName, action);
    };

    const handleRollDice = async (dice: string) => {
        // Dice rolling is handled by the DiceRoller component
        // Results are broadcast via socket
    };

    const handleStartCombat = () => {
        if (!campaignName) return;
        SocketService.startCombat(campaignName);
    };

    const handleNextTurn = () => {
        if (!campaignName) return;
        SocketService.nextTurn(campaignName);
    };

    const handleEndCombat = () => {
        if (!campaignName) return;
        SocketService.endCombat(campaignName);
    };

    // Show loading state
    if (loading) {
        return (
            <ThemeProvider theme={darkTheme}>
                <CssBaseline />
                <Box
                    display="flex"
                    justifyContent="center"
                    alignItems="center"
                    height="100vh"
                    sx={{
                        background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
                        color: 'white'
                    }}
                >
                    <div>Loading...</div>
                </Box>
            </ThemeProvider>
        );
    }

    // Show campaign lobby if not joined
    if (!gameState || !playerId || !campaignName) {
        return (
            <ThemeProvider theme={darkTheme}>
                <CssBaseline />
                <CampaignLobby onJoinCampaign={handleJoinCampaign} />
                <Toaster position="top-right" />
            </ThemeProvider>
        );
    }

    // Main game interface
    return (
        <ThemeProvider theme={darkTheme}>
            <CssBaseline />
            <AnimatePresence mode="wait">
                <GameBoard
                    gameState={gameState}
                    playerId={playerId}
                    campaignName={campaignName}
                    messages={messages}
                    pendingAction={pendingAction}
                    onAction={handlePlayerAction}
                    onRollDice={handleRollDice}
                    onStartCombat={handleStartCombat}
                    onNextTurn={handleNextTurn}
                    onEndCombat={handleEndCombat}
                    onRefreshGameState={refreshGameState}
                    onAddMessage={addMessage}
                    connected={connected} // Pass connection status to GameBoard
                />
            </AnimatePresence>
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: 'rgba(0, 0, 0, 0.8)',
                        color: 'white',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        backdropFilter: 'blur(10px)',
                    },
                }}
            />
        </ThemeProvider>
    );
};

export default App;