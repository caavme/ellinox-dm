// Combat tracking component

import React from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import {
    Box, Typography, Card, CardContent, Button, List, ListItem,
    ListItemText, Chip, LinearProgress, IconButton, Divider
} from '@mui/material';
import {
    SkipNext as NextTurnIcon,
    Stop as EndCombatIcon,
    GpsFixed as CombatIcon
} from '@mui/icons-material';
import { CombatState, Character } from '../types/game';

const CombatCard = styled(Card)`
  background: linear-gradient(135deg, #DC143C 0%, #B22222 100%) !important;
  color: white !important;
  margin-bottom: 16px;
  border: 2px solid #FF4500;
`;

const InitiativeList = styled(List)`
  max-height: 200px;
  overflow-y: auto;
`;

const CurrentTurnItem = styled(ListItem)`
  background: rgba(255, 255, 255, 0.2) !important;
  border-radius: 8px !important;
  margin-bottom: 4px !important;
`;

const TurnItem = styled(ListItem)`
  margin-bottom: 4px !important;
  opacity: 0.7;
`;

interface CombatTrackerProps {
    combat: CombatState;
    characters: Character[];
    onNextTurn: () => void;
    onEndCombat: () => void;
    canControl: boolean;
}

const CombatTracker: React.FC<CombatTrackerProps> = ({
    combat,
    characters,
    onNextTurn,
    onEndCombat,
    canControl,
}) => {
    const getCharacterByName = (name: string) => {
        return characters.find(c => c.name === name);
    };

    const renderInitiativeOrder = () => {
        return combat.initiative_order.map(([name, initiative], index) => {
            const character = getCharacterByName(name);
            const isCurrent = name === combat.current_turn;

            const ItemComponent = isCurrent ? CurrentTurnItem : TurnItem;

            return (
                <motion.div
                    key={name}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                >
                    <ItemComponent>
                        <ListItemText
                            primary={
                                <Box display="flex" alignItems="center" justifyContent="space-between">
                                    <Typography variant="body2" fontWeight={isCurrent ? 'bold' : 'normal'}>
                                        {name}
                                        {isCurrent && ' ←'}
                                    </Typography>
                                    <Chip
                                        label={initiative}
                                        size="small"
                                        color={isCurrent ? 'primary' : 'default'}
                                    />
                                </Box>
                            }
                            secondary={character && (
                                <Box mt={0.5}>
                                    <LinearProgress
                                        variant="determinate"
                                        value={(character.hp.current / character.hp.max) * 100}
                                        sx={{
                                            height: 4,
                                            borderRadius: 2,
                                            backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                            '& .MuiLinearProgress-bar': {
                                                backgroundColor: character.hp.current <= character.hp.max * 0.25
                                                    ? '#ff4444'
                                                    : character.hp.current <= character.hp.max * 0.5
                                                        ? '#ffaa00'
                                                        : '#44ff44'
                                            }
                                        }}
                                    />
                                    <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.8)' }}>
                                        HP: {character.hp.current}/{character.hp.max} | AC: {character.ac}
                                    </Typography>
                                </Box>
                            )}
                        />
                    </ItemComponent>
                </motion.div>
            );
        });
    };

    return (
        <CombatCard>
            <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={2}>
                    <Box display="flex" alignItems="center">
                        <CombatIcon sx={{ mr: 1 }} />
                        <Typography variant="h6">
                            Combat - Round {combat.round}
                        </Typography>
                    </Box>

                    {canControl && (
                        <Box>
                            <IconButton
                                onClick={onNextTurn}
                                sx={{ color: 'white', mr: 1 }}
                                size="small"
                            >
                                <NextTurnIcon />
                            </IconButton>
                            <IconButton
                                onClick={onEndCombat}
                                sx={{ color: 'white' }}
                                size="small"
                            >
                                <EndCombatIcon />
                            </IconButton>
                        </Box>
                    )}
                </Box>

                <Typography variant="subtitle2" sx={{ mb: 1, opacity: 0.9 }}>
                    Initiative Order
                </Typography>

                <InitiativeList dense>
                    {renderInitiativeOrder()}
                </InitiativeList>

                {canControl && (
                    <>
                        <Divider sx={{ my: 2, backgroundColor: 'rgba(255, 255, 255, 0.2)' }} />
                        <Box display="flex" gap={1}>
                            <Button
                                variant="contained"
                                onClick={onNextTurn}
                                startIcon={<NextTurnIcon />}
                                size="small"
                                sx={{
                                    backgroundColor: 'rgba(255, 255, 255, 0.2)',
                                    '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.3)' }
                                }}
                            >
                                Next Turn
                            </Button>
                            <Button
                                variant="outlined"
                                onClick={onEndCombat}
                                startIcon={<EndCombatIcon />}
                                size="small"
                                sx={{
                                    borderColor: 'rgba(255, 255, 255, 0.5)',
                                    color: 'white',
                                    '&:hover': {
                                        borderColor: 'white',
                                        backgroundColor: 'rgba(255, 255, 255, 0.1)'
                                    }
                                }}
                            >
                                End Combat
                            </Button>
                        </Box>
                    </>
                )}

                {combat.current_turn && (
                    <Box mt={2} p={1} sx={{ backgroundColor: 'rgba(255, 255, 255, 0.1)', borderRadius: 1 }}>
                        <Typography variant="body2" textAlign="center">
                            <strong>{combat.current_turn}'s turn</strong>
                        </Typography>
                    </Box>
                )}
            </CardContent>
        </CombatCard>
    );
};

export default CombatTracker;