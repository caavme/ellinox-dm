// Main game board component with settings integration

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Box, Grid, Paper, Typography, Button, IconButton,
    Drawer, useTheme, useMediaQuery, AppBar, Toolbar,
    Badge, Tooltip, Fab, Card, CardContent, Chip,
    LinearProgress, Alert, Avatar, Divider
} from '@mui/material';
import {
    Menu as MenuIcon,
    Close as CloseIcon,
    Settings as SettingsIcon,
    Help as HelpIcon,
    Visibility as LookIcon,
    Search as QuestIcon,
    Person as NPCIcon,
    Security as CombatIcon,
    PersonAdd as CreateCharacterIcon,
    TipsAndUpdates as TipIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';

import ChatPanel from './ChatPanel';
import CharacterSheet from './CharacterSheet';
import DiceRoller from './DiceRoller';
import CombatTracker from './CombatTracker';
import NPCDialog from './NPCDialog';
import SettingsDialog from './SettingsDialog';
import CharacterCreator from './CharacterCreator';
import GameGuide from './GameGuide';
import { GameState, Player, Character, GameMessage, DiceRoll } from '../types/game';

const GlassContainer = styled(Paper)(({ theme }) => ({
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    backdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'white',
    borderRadius: theme.spacing(2),
}));

const SidePanel = styled(Box)(({ theme }) => ({
    height: '100vh',
    overflowY: 'auto',
    padding: theme.spacing(2),
    '&::-webkit-scrollbar': {
        width: '8px',
    },
    '&::-webkit-scrollbar-track': {
        background: 'rgba(255, 255, 255, 0.1)',
        borderRadius: '4px',
    },
    '&::-webkit-scrollbar-thumb': {
        background: 'rgba(255, 255, 255, 0.3)',
        borderRadius: '4px',
    },
}));

const GameContainer = styled('div')`
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  color: white;
  padding-bottom: 20px;
`;

const MainGrid = styled(Grid)`
  min-height: calc(100vh - 32px);
  padding: 16px;
  gap: 16px;
`;

const GamePanel = styled(Paper)`
  background: rgba(0, 0, 0, 0.7) !important;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  max-height: 80vh;
  overflow-y: auto;
  
  &::-webkit-scrollbar {
    width: 8px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 4px;
  }
  
  @media (max-width: 768px) {
    max-height: 60vh;
  }
`;

const StatusCard = styled(Card)`
  background: rgba(255, 255, 255, 0.1) !important;
  margin-bottom: 16px;
  
  .MuiCardContent-root {
    padding: 12px !important;
  }
`;

const ActionBar = styled(Box)`
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 16px;
`;

const QuickActionButton = styled(IconButton)`
  background: rgba(255, 255, 255, 0.1) !important;
  color: white !important;
  border: 1px solid rgba(255, 255, 255, 0.2);
  
  &:hover {
    background: rgba(255, 255, 255, 0.2) !important;
  }
`;

const HelpButton = styled(Fab)`
  position: fixed !important;
  bottom: 20px !important;
  right: 20px !important;
  background: rgba(33, 150, 243, 0.9) !important;
  color: white !important;
  z-index: 1000;
  box-shadow: 0 4px 20px rgba(33, 150, 243, 0.4);
  
  &:hover {
    background: rgba(33, 150, 243, 1) !important;
    transform: scale(1.1);
  }
  
  transition: all 0.2s ease;
`;

interface GameBoardProps {
    gameState: GameState;
    playerId: string;
    campaignName: string;
    messages: GameMessage[];
    pendingAction: string | null;
    onAction: (action: string) => void;
    onRollDice: (dice: string) => void;
    onStartCombat: () => void;
    onNextTurn: () => void;
    onEndCombat: () => void;
    onRefreshGameState?: () => void;
    onAddMessage?: (message: Omit<GameMessage, 'id'>) => void;
    // Add optional connection status prop
    connected?: boolean;
}

const GameBoard: React.FC<GameBoardProps> = ({
    gameState,
    playerId,
    campaignName,
    messages,
    pendingAction,
    onAction,
    onRollDice,
    onStartCombat,
    onNextTurn,
    onEndCombat,
    onRefreshGameState,
    onAddMessage,
    connected = true, // Default to true, can be passed from App.tsx
}) => {
    const [selectedCharacter, setSelectedCharacter] = useState<string | null>(null);
    const [characterCreatorOpen, setCharacterCreatorOpen] = useState(false);
    const [gameGuideOpen, setGameGuideOpen] = useState(false);
    const [showNewPlayerTips, setShowNewPlayerTips] = useState(true);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [drawerOpen, setDrawerOpen] = useState(false);
    
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const messagesRef = useRef<GameMessage[]>([]);

    // Update messages ref
    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    // Use the onAddMessage prop instead of local addMessage
    const addMessage = useCallback((message: Omit<GameMessage, 'id'>) => {
        if (onAddMessage) {
            onAddMessage(message);
        } else {
            console.warn('onAddMessage not provided to GameBoard');
        }
    }, [onAddMessage]);

    // Add welcome message for new players (only once)
    useEffect(() => {
        if (messages.length === 0 && addMessage) {
            addMessage({
                type: 'system',
                content: '🎭 Welcome to your D&D adventure! I am your AI Dungeon Master. Create a character to begin your journey, or click the help button for guidance.',
                timestamp: new Date().toISOString(),
            });
        }
    }, [messages.length, addMessage]);

    // Handle dice roll display
    const handleDiceRoll = useCallback((roll: DiceRoll) => {
        const playerName = gameState.players.find(p => p.id === roll.player_id)?.name || 'Someone';

        let rollText = `🎲 ${playerName} rolled ${roll.dice}: `;
        if (roll.rolls.length > 0) {
            rollText += `[${roll.rolls.join(', ')}]`;
            if (roll.modifier !== 0) {
                rollText += ` ${roll.modifier >= 0 ? '+' : ''}${roll.modifier}`;
            }
        }
        rollText += ` = ${roll.total}`;

        if (roll.critical) rollText += ' 🎯 CRITICAL!';
        if (roll.fumble) rollText += ' 💥 FUMBLE!';

        addMessage({
            type: 'dice_roll',
            player_id: roll.player_id,
            content: rollText,
            timestamp: roll.timestamp,
            data: roll,
        });
    }, [gameState.players, addMessage]);

    // Handle character creation
    const handleCharacterCreated = useCallback(async (character: Character) => {
        addMessage({
            type: 'system',
            content: `✨ ${character.name} the ${character.race} ${character.character_class} has joined the adventure! Welcome to the world of D&D!`,
            timestamp: new Date().toISOString(),
        });

        // Dismiss new player tips
        setShowNewPlayerTips(false);

        // Add first-time player guidance
        setTimeout(() => {
            addMessage({
                type: 'system',
                content: '🎯 Great! Now you can start your adventure. Try using the action buttons above or type what you want to do in the chat. Remember: you can do anything you can imagine!',
                timestamp: new Date().toISOString(),
            });
        }, 2000);

        if (onRefreshGameState) {
            await onRefreshGameState();
        }
    }, [addMessage, onRefreshGameState]);

    // Enhanced quick actions with better descriptions
    const quickActions = [
        {
            label: 'Look Around',
            action: 'I look around carefully to examine my surroundings and notice any important details',
            icon: <LookIcon />,
            description: 'Examine your environment'
        },
        {
            label: 'Search',
            action: 'I search the area thoroughly for anything useful, hidden, or out of place',
            icon: <QuestIcon />,
            description: 'Look for hidden items or secrets'
        },
        {
            label: 'Listen',
            action: 'I listen carefully for any sounds that might give me information about my surroundings',
            icon: <NPCIcon />,
            description: 'Listen for sounds and conversations'
        },
        {
            label: 'Check for Traps',
            action: 'I carefully examine the area for any traps, dangers, or suspicious mechanisms',
            icon: <CombatIcon />,
            description: 'Look for potential dangers'
        },
    ];

    const currentPlayer = gameState.players.find(p => p.id === playerId);
    const playerCharacter = gameState.characters.find(c => c.id === currentPlayer?.character_id);

    return (
        <GameContainer>
            <AppBar position="static" sx={{ background: 'transparent', boxShadow: 'none' }}>
                <Toolbar>
                    <IconButton
                        edge="start"
                        color="inherit"
                        onClick={() => setDrawerOpen(true)}
                        sx={{ mr: 2 }}
                    >
                        <MenuIcon />
                    </IconButton>
                    <Typography variant="h6" color="inherit" sx={{ flexGrow: 1 }}>
                        {campaignName}
                        {connected ? (
                            <Chip
                                label="Connected"
                                size="small"
                                color="success"
                                sx={{ ml: 2 }}
                                variant="outlined"
                            />
                        ) : (
                            <Chip
                                label="Disconnected"
                                size="small"
                                color="error"
                                sx={{ ml: 2 }}
                                variant="outlined"
                            />
                        )}
                    </Typography>
                    <IconButton color="inherit" onClick={() => setSettingsOpen(true)}>
                        <SettingsIcon />
                    </IconButton>
                </Toolbar>
            </AppBar>

            <MainGrid container spacing={2}>
                {/* Left Sidebar - Game Status */}
                <Grid item xs={12} md={3}>
                    <GamePanel>
                        <Box p={2}>
                            <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                                <Typography variant="h6">
                                    📍 {gameState.campaign_name}
                                </Typography>
                                <Tooltip title="How to Play">
                                    <IconButton
                                        onClick={() => setGameGuideOpen(true)}
                                        sx={{ color: 'white' }}
                                        size="small"
                                    >
                                        <HelpIcon />
                                    </IconButton>
                                </Tooltip>
                            </Box>

                            {/* Connection Status */}
                            <StatusCard>
                                <CardContent>
                                    <Typography variant="subtitle2" color="primary">
                                        🔌 Connection Status
                                    </Typography>
                                    <Box display="flex" alignItems="center" mt={1}>
                                        <Badge
                                            variant="dot"
                                            color={connected ? "success" : "error"}
                                            sx={{ mr: 1 }}
                                        >
                                            <Typography variant="body2">
                                                {connected ? "Connected" : "Disconnected"}
                                            </Typography>
                                        </Badge>
                                        {connected && (
                                            <Typography variant="caption" sx={{ ml: 1, opacity: 0.7 }}>
                                                • Ready to play
                                            </Typography>
                                        )}
                                    </Box>
                                </CardContent>
                            </StatusCard>

                            {/* New Player Tips */}
                            {showNewPlayerTips && gameState.characters.length === 0 && (
                                <Alert
                                    severity="info"
                                    sx={{
                                        mb: 2,
                                        backgroundColor: 'rgba(33, 150, 243, 0.2)',
                                        '& .MuiAlert-message': { color: 'white' }
                                    }}
                                    icon={<TipIcon />}
                                    onClose={() => setShowNewPlayerTips(false)}
                                >
                                    <Typography variant="caption">
                                        <strong>New to D&D?</strong> Start by creating a character,
                                        then use the action buttons or type what you want to do!
                                    </Typography>
                                </Alert>
                            )}

                            {/* Location Status */}
                            <StatusCard>
                                <CardContent>
                                    <Typography variant="subtitle2" color="primary">
                                        🗺️ Current Location
                                    </Typography>
                                    <Typography variant="h6">{gameState.location.name}</Typography>
                                    <Typography variant="body2" sx={{ mt: 1, opacity: 0.8 }}>
                                        {gameState.location.description}
                                    </Typography>

                                    {gameState.location.features.length > 0 && (
                                        <Box mt={1}>
                                            <Typography variant="caption">Features:</Typography>
                                            <Box mt={0.5}>
                                                {gameState.location.features.map((feature, idx) => (
                                                    <Chip key={idx} label={feature} size="small" sx={{ mr: 0.5, mb: 0.5 }} />
                                                ))}
                                            </Box>
                                        </Box>
                                    )}

                                    {Object.keys(gameState.location.connections).length > 0 && (
                                        <Box mt={1}>
                                            <Typography variant="caption">Exits:</Typography>
                                            <Box mt={0.5}>
                                                {Object.entries(gameState.location.connections).map(([direction, _]) => (
                                                    <Chip key={direction} label={direction} size="small" variant="outlined" sx={{ mr: 0.5, mb: 0.5 }} />
                                                ))}
                                            </Box>
                                        </Box>
                                    )}
                                </CardContent>
                            </StatusCard>

                            {/* Party Status */}
                            <StatusCard>
                                <CardContent>
                                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                                        <Typography variant="subtitle2" color="primary">
                                            👥 Party ({gameState.characters.length})
                                        </Typography>
                                        <Button
                                            size="small"
                                            startIcon={<CreateCharacterIcon />}
                                            onClick={() => setCharacterCreatorOpen(true)}
                                            sx={{
                                                color: 'white',
                                                borderColor: 'rgba(255, 255, 255, 0.3)',
                                                '&:hover': {
                                                    borderColor: 'rgba(255, 255, 255, 0.5)',
                                                    backgroundColor: 'rgba(255, 255, 255, 0.1)'
                                                }
                                            }}
                                            variant="outlined"
                                        >
                                            Create
                                        </Button>
                                    </Box>

                                    {gameState.characters.length === 0 ? (
                                        <Box textAlign="center" py={2}>
                                            <Typography variant="body2" sx={{ opacity: 0.7, mb: 1 }}>
                                                No characters in the party yet.
                                            </Typography>
                                            <Typography variant="caption" sx={{ opacity: 0.6 }}>
                                                Create your first character to begin your adventure!
                                            </Typography>
                                        </Box>
                                    ) : (
                                        gameState.characters.map(character => (
                                            <Box key={character.id} sx={{ mt: 1, p: 1, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                                                <Box display="flex" justifyContent="space-between" alignItems="center">
                                                    <Typography variant="body2" fontWeight="bold">
                                                        {character.name}
                                                    </Typography>
                                                    <Typography variant="caption">
                                                        Lv.{character.level}
                                                    </Typography>
                                                </Box>
                                                <Typography variant="caption" display="block">
                                                    {character.race.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} {character.character_class.replace(/\b\w/g, l => l.toUpperCase())}
                                                </Typography>
                                                <Box mt={0.5}>
                                                    <LinearProgress
                                                        variant="determinate"
                                                        value={(character.hp.current / character.hp.max) * 100}
                                                        sx={{ height: 6, borderRadius: 3 }}
                                                    />
                                                    <Typography variant="caption">
                                                        HP: {character.hp.current}/{character.hp.max} | AC: {character.ac}
                                                    </Typography>
                                                </Box>
                                                {character.conditions.length > 0 && (
                                                    <Box mt={0.5}>
                                                        {character.conditions.map(condition => (
                                                            <Chip key={condition} label={condition} size="small" color="warning" sx={{ mr: 0.5 }} />
                                                        ))}
                                                    </Box>
                                                )}
                                            </Box>
                                        ))
                                    )}
                                </CardContent>
                            </StatusCard>

                            {/* NPCs Present */}
                            {gameState.npcs.length > 0 && (
                                <StatusCard>
                                    <CardContent>
                                        <Typography variant="subtitle2" color="primary">
                                            👤 NPCs Present
                                        </Typography>
                                        <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', mb: 1 }}>
                                            You can interact with these characters
                                        </Typography>
                                        {gameState.npcs.map(npc => (
                                            <Box key={npc.id} sx={{ mt: 1, p: 1, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 1 }}>
                                                <Typography variant="body2" fontWeight="bold">
                                                    {npc.name}
                                                </Typography>
                                                <Typography variant="caption" display="block" sx={{ opacity: 0.8 }}>
                                                    {npc.description}
                                                </Typography>
                                                <Box mt={0.5}>
                                                    {npc.quest_giver && (
                                                        <Chip label="Quest Giver" size="small" color="primary" sx={{ mr: 0.5 }} />
                                                    )}
                                                    {npc.merchant && (
                                                        <Chip label="Merchant" size="small" color="secondary" sx={{ mr: 0.5 }} />
                                                    )}
                                                    <Chip
                                                        label={npc.attitude}
                                                        size="small"
                                                        color={npc.attitude === 'friendly' ? 'success' : npc.attitude === 'hostile' ? 'error' : 'default'}
                                                    />
                                                </Box>
                                            </Box>
                                        ))}
                                    </CardContent>
                                </StatusCard>
                            )}

                            {/* Combat Status */}
                            {gameState.combat.active && (
                                <CombatTracker
                                    combat={gameState.combat}
                                    characters={gameState.characters}
                                    onNextTurn={onNextTurn}
                                    onEndCombat={onEndCombat}
                                    canControl={true}
                                />
                            )}

                            {/* Online Players */}
                            <StatusCard>
                                <CardContent>
                                    <Typography variant="subtitle2" color="primary">
                                        🌐 Online Players ({gameState.players.length})
                                    </Typography>
                                    {gameState.players.map(player => (
                                        <Box key={player.id} display="flex" alignItems="center" mt={1}>
                                            <Badge
                                                variant="dot"
                                                color="success"
                                                sx={{ mr: 1 }}
                                            >
                                                <Avatar sx={{ width: 24, height: 24, fontSize: '0.8rem' }}>
                                                    {player.name[0].toUpperCase()}
                                                </Avatar>
                                            </Badge>
                                            <Typography variant="body2">
                                                {player.name}
                                                {player.is_dm && ' (DM)'}
                                                {player.id === playerId && ' (You)'}
                                            </Typography>
                                        </Box>
                                    ))}
                                </CardContent>
                            </StatusCard>
                        </Box>
                    </GamePanel>
                </Grid>

                {/* Main Game Area */}
                <Grid item xs={12} md={6}>
                    <GamePanel>
                        <Box p={2}>
                            {/* Quick Actions */}
                            <Box mb={2}>
                                <Typography variant="subtitle2" sx={{ mb: 1, opacity: 0.8 }}>
                                    Quick Actions - Click to perform common D&D actions:
                                </Typography>
                                <ActionBar>
                                    {quickActions.map((quickAction, idx) => (
                                        <Tooltip
                                            key={idx}
                                            title={
                                                <Box>
                                                    <Typography variant="subtitle2">{quickAction.label}</Typography>
                                                    <Typography variant="caption">{quickAction.description}</Typography>
                                                </Box>
                                            }
                                        >
                                            <QuickActionButton
                                                onClick={() => {
                                                    console.log('🔧 Quick action clicked:', quickAction.action);
                                                    onAction(quickAction.action);
                                                }}
                                                size="small"
                                                disabled={!connected} // Disable when not connected
                                            >
                                                {quickAction.icon}
                                            </QuickActionButton>
                                        </Tooltip>
                                    ))}

                                    {!gameState.combat.active && (
                                        <Tooltip title="Start a combat encounter">
                                            <QuickActionButton
                                                onClick={onStartCombat}
                                                size="small"
                                                color="error"
                                                disabled={!connected} // Disable when not connected
                                            >
                                                <CombatIcon />
                                            </QuickActionButton>
                                        </Tooltip>
                                    )}
                                </ActionBar>
                            </Box>

                            {/* Chat Panel */}
                            <ChatPanel
                                messages={messages}
                                pendingAction={pendingAction}
                                onSendAction={onAction}
                                playerName={currentPlayer?.name || 'You'}
                            />
                        </Box>
                    </GamePanel>
                </Grid>

                {/* Right Sidebar - Tools */}
                <Grid item xs={12} md={3}>
                    <GamePanel>
                        <Box p={2}>
                            {/* Dice Roller */}
                            <Box mb={2}>
                                <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                    🎲 Dice Roller
                                </Typography>
                                <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', mb: 1 }}>
                                    Roll dice for skill checks, attacks, and damage
                                </Typography>
                            </Box>
                            <DiceRoller
                                onRoll={onRollDice}
                                onRollResult={handleDiceRoll}
                                playerId={playerId}
                            />

                            <Divider sx={{ my: 2, bgcolor: 'rgba(255,255,255,0.1)' }} />

                            {/* Character Sheet */}
                            {playerCharacter ? (
                                <>
                                    <Typography variant="subtitle2" sx={{ mb: 1 }}>
                                        📜 Your Character
                                    </Typography>
                                    <CharacterSheet
                                        character={playerCharacter}
                                        compact={true}
                                    />
                                </>
                            ) : (
                                <Box textAlign="center" py={2}>
                                    <Typography variant="body2" sx={{ opacity: 0.7 }}>
                                        Create a character to see their stats here
                                    </Typography>
                                </Box>
                            )}

                            {/* Quests */}
                            {(gameState.quests.available.length > 0 || gameState.quests.active.length > 0) && (
                                <>
                                    <Divider sx={{ my: 2, bgcolor: 'rgba(255,255,255,0.1)' }} />
                                    <StatusCard>
                                        <CardContent>
                                            <Typography variant="subtitle2" color="primary">
                                                📜 Quests
                                            </Typography>

                                            {gameState.quests.active.length > 0 && (
                                                <>
                                                    <Typography variant="caption" color="success.main" sx={{ mt: 1, display: 'block' }}>
                                                        Active ({gameState.quests.active.length})
                                                    </Typography>
                                                    {gameState.quests.active.map(quest => (
                                                        <Box key={quest.id} sx={{ mt: 1, p: 1, bgcolor: 'rgba(76, 175, 80, 0.1)', borderRadius: 1 }}>
                                                            <Typography variant="body2" fontWeight="bold">
                                                                {quest.title}
                                                            </Typography>
                                                            <Typography variant="caption" display="block">
                                                                {quest.description}
                                                            </Typography>
                                                            <LinearProgress
                                                                variant="determinate"
                                                                value={(quest.completed_objectives.filter(Boolean).length / quest.objectives.length) * 100}
                                                                sx={{ mt: 0.5, height: 4 }}
                                                            />
                                                        </Box>
                                                    ))}
                                                </>
                                            )}

                                            {gameState.quests.available.length > 0 && (
                                                <>
                                                    <Typography variant="caption" color="info.main" sx={{ mt: gameState.quests.active.length > 0 ? 2 : 1, display: 'block' }}>
                                                        Available ({gameState.quests.available.length})
                                                    </Typography>
                                                    {gameState.quests.available.map(quest => (
                                                        <Box key={quest.id} sx={{ mt: 1, p: 1, bgcolor: 'rgba(33, 150, 243, 0.1)', borderRadius: 1 }}>
                                                            <Typography variant="body2" fontWeight="bold">
                                                                {quest.title}
                                                            </Typography>
                                                            <Typography variant="caption" display="block">
                                                                Level {quest.level_requirement} • {quest.rewards.xp} XP • {quest.rewards.gp} GP
                                                            </Typography>
                                                        </Box>
                                                    ))}
                                                </>
                                            )}
                                        </CardContent>
                                    </StatusCard>
                                </>
                            )}
                        </Box>
                    </GamePanel>
                </Grid>
            </MainGrid>

            {/* Floating Help Button */}
            <HelpButton onClick={() => setGameGuideOpen(true)}>
                <HelpIcon />
            </HelpButton>

            {/* Character Creator Modal */}
            <CharacterCreator
                open={characterCreatorOpen}
                onClose={() => setCharacterCreatorOpen(false)}
                onCharacterCreated={handleCharacterCreated}
                campaignName={campaignName}
            />

            {/* Game Guide Modal */}
            <GameGuide
                open={gameGuideOpen}
                onClose={() => setGameGuideOpen(false)}
            />

            {/* Settings Drawer */}
            <Drawer
                anchor="right"
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                sx={{
                    '& .MuiDrawer-paper': {
                        backgroundColor: 'rgba(18, 18, 18, 0.9)',
                        color: 'white',
                        width: '240px',
                        border: 'none',
                        backdropFilter: 'blur(10px)',
                    },
                }}
            >
                <Box p={2} role="presentation">
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="h6">Menu</Typography>
                        <IconButton onClick={() => setDrawerOpen(false)} size="small">
                            <CloseIcon />
                        </IconButton>
                    </Box>

                    <Divider sx={{ bgcolor: 'rgba(255, 255, 255, 0.1)', mb: 2 }} />

                    <Box>
                        <Button
                            onClick={() => {
                                setDrawerOpen(false);
                                setCharacterCreatorOpen(true);
                            }}
                            fullWidth
                            variant="outlined"
                            sx={{ mb: 1, color: 'white', borderColor: 'rgba(255, 255, 255, 0.3)' }}
                            startIcon={<CreateCharacterIcon />}
                        >
                            Create Character
                        </Button>

                        <Button
                            onClick={() => {
                                setDrawerOpen(false);
                                setGameGuideOpen(true);
                            }}
                            fullWidth
                            variant="outlined"
                            sx={{ mb: 1, color: 'white', borderColor: 'rgba(255, 255, 255, 0.3)' }}
                            startIcon={<HelpIcon />}
                        >
                            How to Play
                        </Button>

                        <Button
                            onClick={() => {
                                setDrawerOpen(false);
                                setSettingsOpen(true);
                            }}
                            fullWidth
                            variant="outlined"
                            sx={{ mb: 1, color: 'white', borderColor: 'rgba(255, 255, 255, 0.3)' }}
                            startIcon={<SettingsIcon />}
                        >
                            Settings
                        </Button>
                    </Box>

                    <Box mt={2} textAlign="center">
                        <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                            Ellinox DM • Version 1.0
                        </Typography>
                    </Box>
                </Box>
            </Drawer>

            {/* Settings Dialog */}
            <SettingsDialog
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
            />
        </GameContainer>
    );
};

export default GameBoard;