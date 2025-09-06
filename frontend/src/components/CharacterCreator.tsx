// Character creation modal component

import React, { useState, useMemo } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Button, Grid, FormControl, InputLabel,
    Select, MenuItem, Typography, Box, Stepper,
    Step, StepLabel, Slider, Alert
} from '@mui/material';
import { Character, RACES, CHARACTER_CLASSES, AbilityScores } from '../types/game';
import ApiService from '../services/api';
import toast from 'react-hot-toast';

interface CharacterCreatorProps {
    open: boolean;
    onClose: () => void;
    onCharacterCreated: (character: Character) => void;
    campaignName: string;
}

// Point buy system that converts to proper D&D ability scores
const POINT_BUY_CONFIG = {
    MAX_TOTAL_POINTS: 30, // Maximum total points to spend
    MIN_STAT: 0,          // Minimum stat value in our system
    MAX_STAT: 10,         // Maximum stat value in our system
    // Conversion from our 0-10 scale to D&D ability scores (8-18)
    convertToD20: (value: number) => Math.max(8, Math.min(18, 8 + value)),
    // Each stat point costs exactly 1 point (1:1 ratio)
};

const CharacterCreator: React.FC<CharacterCreatorProps> = ({
    open,
    onClose,
    onCharacterCreated,
    campaignName,
}) => {
    const [step, setStep] = useState(0);
    const [characterData, setCharacterData] = useState({
        name: '',
        race: 'human',
        character_class: 'fighter',
        background: '',
        strength: 5,
        dexterity: 5,
        constitution: 5,
        intelligence: 5,
        wisdom: 5,
        charisma: 5,
    });
    const [loading, setLoading] = useState(false);

    const steps = ['Basic Info', 'Ability Scores', 'Review'];

    // Calculate total points spent and remaining
    const pointsSpent = useMemo(() => {
        const stats = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma'];
        return stats.reduce((total, stat) => {
            const value = characterData[stat as keyof typeof characterData] as number;
            return total + value; // Each stat point costs 1 point
        }, 0);
    }, [characterData]);

    const remainingPoints = POINT_BUY_CONFIG.MAX_TOTAL_POINTS - pointsSpent;

    // Helper function to calculate D&D modifier
    const getModifier = (rawScore: number) => {
        const d20Score = POINT_BUY_CONFIG.convertToD20(rawScore);
        return Math.floor((d20Score - 10) / 2);
    };

    // Helper function to format modifier
    const formatModifier = (mod: number) => mod >= 0 ? `+${mod}` : `${mod}`;

    // Convert our character data to proper D&D ability scores for backend
    const convertToD20Scores = () => ({
        name: characterData.name,
        race: characterData.race,
        character_class: characterData.character_class,
        background: characterData.background,
        strength: POINT_BUY_CONFIG.convertToD20(characterData.strength),
        dexterity: POINT_BUY_CONFIG.convertToD20(characterData.dexterity),
        constitution: POINT_BUY_CONFIG.convertToD20(characterData.constitution),
        intelligence: POINT_BUY_CONFIG.convertToD20(characterData.intelligence),
        wisdom: POINT_BUY_CONFIG.convertToD20(characterData.wisdom),
        charisma: POINT_BUY_CONFIG.convertToD20(characterData.charisma),
    });

    const handleNext = () => {
        setStep(prev => prev + 1);
    };

    const handleBack = () => {
        setStep(prev => prev - 1);
    };

    const handleCreateCharacter = async () => {
        setLoading(true);
        try {
            // Convert our 0-10 scale to proper D&D ability scores
            const d20CharacterData = convertToD20Scores();
            const character = await ApiService.createCharacter(campaignName, d20CharacterData);
            onCharacterCreated(character);
            toast.success(`Created ${character.name}!`);
            handleClose();
        } catch (error) {
            toast.error(ApiService.handleError(error));
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setStep(0);
        setCharacterData({
            name: '',
            race: 'human',
            character_class: 'fighter',
            background: '',
            strength: 5,
            dexterity: 5,
            constitution: 5,
            intelligence: 5,
            wisdom: 5,
            charisma: 5,
        });
        onClose();
    };

    const handleStatChange = (statName: string, newValue: number) => {
        setCharacterData({
            ...characterData,
            [statName]: newValue
        });
    };

    const renderStepContent = () => {
        switch (step) {
            case 0:
                return (
                    <Grid container spacing={2}>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Character Name"
                                value={characterData.name}
                                onChange={(e) => setCharacterData({ ...characterData, name: e.target.value })}
                                variant="outlined"
                            />
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Race</InputLabel>
                                <Select
                                    value={characterData.race}
                                    label="Race"
                                    onChange={(e) => setCharacterData({ ...characterData, race: e.target.value })}
                                >
                                    {RACES.map(race => (
                                        <MenuItem key={race} value={race}>
                                            {race.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12} sm={6}>
                            <FormControl fullWidth>
                                <InputLabel>Class</InputLabel>
                                <Select
                                    value={characterData.character_class}
                                    label="Class"
                                    onChange={(e) => setCharacterData({ ...characterData, character_class: e.target.value })}
                                >
                                    {CHARACTER_CLASSES.map(cls => (
                                        <MenuItem key={cls} value={cls}>
                                            {cls.replace(/\b\w/g, l => l.toUpperCase())}
                                        </MenuItem>
                                    ))}
                                </Select>
                            </FormControl>
                        </Grid>
                        <Grid item xs={12}>
                            <TextField
                                fullWidth
                                label="Background"
                                value={characterData.background}
                                onChange={(e) => setCharacterData({ ...characterData, background: e.target.value })}
                                placeholder="e.g., Noble, Criminal, Acolyte"
                                variant="outlined"
                            />
                        </Grid>
                    </Grid>
                );

            case 1:
                return (
                    <Box>
                        {/* Point Buy Status */}
                        <Box mb={3} p={2} bgcolor="rgba(255, 255, 255, 0.05)" borderRadius={1}>
                            <Typography variant="h6" gutterBottom>
                                Point Allocation System
                            </Typography>
                            <Typography variant="body2" color={remainingPoints < 0 ? 'error' : 'text.secondary'}>
                                Points Used: {pointsSpent} / {POINT_BUY_CONFIG.MAX_TOTAL_POINTS}
                            </Typography>
                            <Typography variant="body2" color={remainingPoints < 0 ? 'error' : remainingPoints > 0 ? 'warning' : 'success'}>
                                Remaining Points: {remainingPoints}
                            </Typography>
                            {remainingPoints < 0 && (
                                <Alert severity="error" sx={{ mt: 1 }}>
                                    You have exceeded the maximum point limit of {POINT_BUY_CONFIG.MAX_TOTAL_POINTS} points. Please reduce some ability scores.
                                </Alert>
                            )}
                            {remainingPoints > 0 && (
                                <Alert severity="warning" sx={{ mt: 1 }}>
                                    You have {remainingPoints} unspent points. Consider allocating them to maximize your character's potential.
                                </Alert>
                            )}
                        </Box>

                        <Grid container spacing={3}>
                            {Object.entries({
                                strength: 'Strength',
                                dexterity: 'Dexterity',
                                constitution: 'Constitution',
                                intelligence: 'Intelligence',
                                wisdom: 'Wisdom',
                                charisma: 'Charisma',
                            }).map(([key, label]) => {
                                const currentValue = characterData[key as keyof typeof characterData] as number;
                                const d20Score = POINT_BUY_CONFIG.convertToD20(currentValue);
                                const modifier = getModifier(currentValue);
                                
                                return (
                                    <Grid item xs={12} sm={6} key={key}>
                                        <Box>
                                            <Typography variant="subtitle2" gutterBottom>
                                                {label}: {currentValue} → D&D: {d20Score} ({formatModifier(modifier)})
                                            </Typography>
                                            <Slider
                                                value={currentValue}
                                                onChange={(_, value) => handleStatChange(key, value as number)}
                                                min={POINT_BUY_CONFIG.MIN_STAT}
                                                max={POINT_BUY_CONFIG.MAX_STAT}
                                                step={1}
                                                marks={[
                                                    { value: 0, label: '0→8' },
                                                    { value: 2, label: '2→10' },
                                                    { value: 5, label: '5→13' },
                                                    { value: 7, label: '7→15' },
                                                    { value: 10, label: '10→18' }
                                                ]}
                                                valueLabelDisplay="auto"
                                                sx={{
                                                    '& .MuiSlider-thumb': {
                                                        backgroundColor: remainingPoints >= 0 ? 'primary.main' : 'error.main'
                                                    },
                                                    '& .MuiSlider-track': {
                                                        backgroundColor: remainingPoints >= 0 ? 'primary.main' : 'error.main'
                                                    }
                                                }}
                                            />
                                            <Typography variant="caption" color="text.secondary">
                                                Cost: {currentValue} points → D&D Score: {d20Score} (Modifier: {formatModifier(modifier)})
                                            </Typography>
                                        </Box>
                                    </Grid>
                                );
                            })}
                        </Grid>

                        {/* Point System Reference */}
                        <Box mt={3} p={2} bgcolor="rgba(255, 255, 255, 0.05)" borderRadius={1}>
                            <Typography variant="subtitle2" gutterBottom>
                                Point System Explanation:
                            </Typography>
                            <Typography variant="caption" component="div">
                                • Each point costs exactly 1 point from your budget of 30
                            </Typography>
                            <Typography variant="caption" component="div">
                                • 0-10 scale converts to D&D ability scores 8-18
                            </Typography>
                            <Typography variant="caption" component="div">
                                • Formula: D&D Score = Your Points + 8
                            </Typography>
                            <Typography variant="caption" component="div">
                                • Modifier = (D&D Score - 10) ÷ 2 (rounded down)
                            </Typography>
                        </Box>
                    </Box>
                );

            case 2:
                return (
                    <Box>
                        <Typography variant="h6" gutterBottom>
                            Character Summary
                        </Typography>

                        <Typography variant="body1" paragraph>
                            <strong>Name:</strong> {characterData.name}
                        </Typography>
                        <Typography variant="body1" paragraph>
                            <strong>Race:</strong> {characterData.race.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                        </Typography>
                        <Typography variant="body1" paragraph>
                            <strong>Class:</strong> {characterData.character_class.replace(/\b\w/g, l => l.toUpperCase())}
                        </Typography>
                        <Typography variant="body1" paragraph>
                            <strong>Background:</strong> {characterData.background || 'Adventurer'}
                        </Typography>

                        {/* Point Summary */}
                        <Box mb={2} p={2} bgcolor={remainingPoints === 0 ? "rgba(0, 255, 0, 0.1)" : remainingPoints > 0 ? "rgba(255, 255, 0, 0.1)" : "rgba(255, 0, 0, 0.1)"} borderRadius={1}>
                            <Typography variant="body2" color={remainingPoints === 0 ? "success" : remainingPoints > 0 ? "warning" : "error"}>
                                Total Points Used: {pointsSpent} / {POINT_BUY_CONFIG.MAX_TOTAL_POINTS}
                                {remainingPoints > 0 && ` (${remainingPoints} unspent)`}
                                {remainingPoints < 0 && ` (${Math.abs(remainingPoints)} over limit)`}
                            </Typography>
                        </Box>

                        <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                            D&D Ability Scores (Final Values)
                        </Typography>
                        <Grid container spacing={2}>
                            {Object.entries({
                                strength: 'STR',
                                dexterity: 'DEX',
                                constitution: 'CON',
                                intelligence: 'INT',
                                wisdom: 'WIS',
                                charisma: 'CHA',
                            }).map(([key, abbr]) => {
                                const rawScore = characterData[key as keyof typeof characterData] as number;
                                const d20Score = POINT_BUY_CONFIG.convertToD20(rawScore);
                                const modifier = getModifier(rawScore);
                                return (
                                    <Grid item xs={4} key={key}>
                                        <Box textAlign="center" p={1} border="1px solid #ccc" borderRadius={1}>
                                            <Typography variant="caption">{abbr}</Typography>
                                            <Typography variant="h6">{d20Score}</Typography>
                                            <Typography variant="caption">{formatModifier(modifier)}</Typography>
                                            <Typography variant="caption" display="block" color="text.secondary">
                                                ({rawScore} pts)
                                            </Typography>
                                        </Box>
                                    </Grid>
                                );
                            })}
                        </Grid>

                        {/* Character Strengths/Weaknesses Summary */}
                        <Box mt={3} p={2} bgcolor="rgba(255, 255, 255, 0.05)" borderRadius={1}>
                            <Typography variant="subtitle2" gutterBottom>
                                Character Profile:
                            </Typography>
                            {Object.entries(characterData).slice(4).map(([stat, value]) => {
                                const d20Score = POINT_BUY_CONFIG.convertToD20(value as number);
                                const modifier = getModifier(value as number);
                                const label = stat.charAt(0).toUpperCase() + stat.slice(1);
                                let description = '';
                                
                                if (modifier >= 3) description = 'Exceptional';
                                else if (modifier >= 1) description = 'Above Average';
                                else if (modifier === 0) description = 'Average';
                                else if (modifier >= -2) description = 'Below Average';
                                else description = 'Poor';
                                
                                return (
                                    <Typography key={stat} variant="caption" component="div">
                                        <strong>{label}:</strong> {description} (D&D {d20Score}, {formatModifier(modifier)})
                                    </Typography>
                                );
                            })}
                        </Box>
                    </Box>
                );

            default:
                return null;
        }
    };

    const canProceed = () => {
        switch (step) {
            case 0:
                return characterData.name.trim().length > 0;
            case 1:
                return remainingPoints >= 0; // Can't proceed if over point limit
            case 2:
                return true;
            default:
                return false;
        }
    };

    return (
        <Dialog
            open={open}
            onClose={handleClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    color: 'white',
                }
            }}
        >
            <DialogTitle>
                Create New Character
                <Box mt={2}>
                    <Stepper activeStep={step} alternativeLabel>
                        {steps.map((label) => (
                            <Step key={label}>
                                <StepLabel sx={{ '& .MuiStepLabel-label': { color: 'white' } }}>
                                    {label}
                                </StepLabel>
                            </Step>
                        ))}
                    </Stepper>
                </Box>
            </DialogTitle>

            <DialogContent sx={{ minHeight: 400 }}>
                {renderStepContent()}
            </DialogContent>

            <DialogActions>
                <Button onClick={handleClose}>
                    Cancel
                </Button>
                {step > 0 && (
                    <Button onClick={handleBack}>
                        Back
                    </Button>
                )}
                {step < steps.length - 1 ? (
                    <Button
                        onClick={handleNext}
                        variant="contained"
                        disabled={!canProceed()}
                    >
                        Next
                    </Button>
                ) : (
                    <Button
                        onClick={handleCreateCharacter}
                        variant="contained"
                        disabled={loading || !canProceed()}
                    >
                        {loading ? 'Creating...' : 'Create Character'}
                    </Button>
                )}
            </DialogActions>
        </Dialog>
    );
};

export default CharacterCreator;