// Dice rolling component

import React, { useState } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import {
    Box, TextField, Button, Typography, Card, CardContent,
    Chip, IconButton, Grid
} from '@mui/material';
import { Casino as DiceIcon } from '@mui/icons-material';
import { DiceRoll } from '../types/game';
import ApiService from '../services/api';

const DiceCard = styled(Card)`
  background: rgba(255, 255, 255, 0.1) !important;
  margin-bottom: 16px;
`;

const DiceButton = styled(Button)`
  margin: 4px !important;
  min-width: 60px !important;
`;

const RollResult = styled(motion.div)`
  background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
  color: #333;
  padding: 12px;
  border-radius: 8px;
  margin: 8px 0;
  text-align: center;
  font-weight: bold;
`;

interface DiceRollerProps {
    onRoll: (dice: string) => void;
    onRollResult: (roll: DiceRoll) => void;
    playerId: string;
}

const DiceRoller: React.FC<DiceRollerProps> = ({
    onRoll,
    onRollResult,
    playerId,
}) => {
    const [diceInput, setDiceInput] = useState('1d20');
    const [lastRoll, setLastRoll] = useState<DiceRoll | null>(null);
    const [isRolling, setIsRolling] = useState(false);

    const commonDice = [
        { label: 'd4', dice: '1d4' },
        { label: 'd6', dice: '1d6' },
        { label: 'd8', dice: '1d8' },
        { label: 'd10', dice: '1d10' },
        { label: 'd12', dice: '1d12' },
        { label: 'd20', dice: '1d20' },
        { label: 'd100', dice: '1d100' },
    ];

    const quickRolls = [
        { label: 'Attack', dice: '1d20+3' },
        { label: 'Damage', dice: '1d8+2' },
        { label: 'Save', dice: '1d20+2' },
        { label: 'Skill', dice: '1d20+1' },
    ];

    const handleRoll = async (dice: string) => {
        setIsRolling(true);
        try {
            const result = await ApiService.rollDice(dice, playerId);
            setLastRoll(result);
            onRollResult(result);
            onRoll(dice);
        } catch (error) {
            console.error('Error rolling dice:', error);
        } finally {
            setIsRolling(false);
        }
    };

    const handleCustomRoll = () => {
        if (diceInput.trim()) {
            handleRoll(diceInput.trim());
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleCustomRoll();
        }
    };

    return (
        <Box>
            <Typography variant="h6" gutterBottom>
                🎲 Dice Roller
            </Typography>

            {/* Custom Dice Input */}
            <Box display="flex" gap={1} mb={2}>
                <TextField
                    size="small"
                    value={diceInput}
                    onChange={(e) => setDiceInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="1d20+3"
                    variant="outlined"
                    sx={{
                        flex: 1,
                        '& .MuiOutlinedInput-root': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            color: 'white',
                            '& fieldset': {
                                borderColor: 'rgba(255, 255, 255, 0.3)',
                            },
                        },
                    }}
                />
                <Button
                    variant="contained"
                    onClick={handleCustomRoll}
                    disabled={isRolling || !diceInput.trim()}
                    startIcon={<DiceIcon />}
                >
                    Roll
                </Button>
            </Box>

            {/* Common Dice */}
            <Typography variant="subtitle2" gutterBottom>
                Quick Dice
            </Typography>
            <Box mb={2}>
                <Grid container spacing={1}>
                    {commonDice.map((die) => (
                        <Grid item key={die.dice}>
                            <DiceButton
                                size="small"
                                variant="outlined"
                                onClick={() => handleRoll(die.dice)}
                                disabled={isRolling}
                                sx={{ color: 'white', borderColor: 'rgba(255, 255, 255, 0.3)' }}
                            >
                                {die.label}
                            </DiceButton>
                        </Grid>
                    ))}
                </Grid>
            </Box>

            {/* Quick Rolls */}
            <Typography variant="subtitle2" gutterBottom>
                Quick Rolls
            </Typography>
            <Box mb={2}>
                <Grid container spacing={1}>
                    {quickRolls.map((roll) => (
                        <Grid item key={roll.dice}>
                            <DiceButton
                                size="small"
                                variant="contained"
                                onClick={() => handleRoll(roll.dice)}
                                disabled={isRolling}
                                color="secondary"
                            >
                                {roll.label}
                            </DiceButton>
                        </Grid>
                    ))}
                </Grid>
            </Box>

            {/* Last Roll Result */}
            {lastRoll && (
                <RollResult
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                >
                    <Typography variant="body2" fontWeight="bold">
                        {lastRoll.dice}: {lastRoll.rolls.length > 0 && `[${lastRoll.rolls.join(', ')}]`}
                        {lastRoll.modifier !== 0 && ` ${lastRoll.modifier >= 0 ? '+' : ''}${lastRoll.modifier}`}
                        {' = '}{lastRoll.total}
                    </Typography>

                    <Box mt={1} display="flex" justifyContent="center" gap={1}>
                        {lastRoll.critical && (
                            <Chip label="CRITICAL!" size="small" color="success" />
                        )}
                        {lastRoll.fumble && (
                            <Chip label="FUMBLE!" size="small" color="error" />
                        )}
                    </Box>
                </RollResult>
            )}
        </Box>
    );
};

export default DiceRoller;