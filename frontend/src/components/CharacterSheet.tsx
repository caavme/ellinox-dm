// Character sheet component

import React, { useState } from 'react';
import styled from 'styled-components';
import {
    Box, Typography, Card, CardContent, Chip, LinearProgress,
    Accordion, AccordionSummary, AccordionDetails, Grid, Divider
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { Character } from '../types/game';

const CharacterCard = styled(Card)`
  background: rgba(255, 255, 255, 0.1) !important;
  margin-bottom: 16px;
`;

const StatBox = styled(Box)`
  background: rgba(255, 255, 255, 0.05);
  padding: 8px;
  border-radius: 4px;
  text-align: center;
`;

interface CharacterSheetProps {
    character: Character;
    compact?: boolean;
}

const CharacterSheet: React.FC<CharacterSheetProps> = ({
    character,
    compact = false,
}) => {
    const getModifier = (score: number) => Math.floor((score - 10) / 2);
    const formatModifier = (modifier: number) => modifier >= 0 ? `+${modifier}` : `${modifier}`;

    const getProficiencyBonus = (level: number) => Math.ceil(level / 4) + 1;

    if (compact) {
        return (
            <CharacterCard>
                <CardContent>
                    <Typography variant="h6" gutterBottom>
                        👤 {character.name}
                    </Typography>

                    <Typography variant="body2" color="textSecondary" gutterBottom>
                        Level {character.level} {character.race.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} {character.character_class.replace(/\b\w/g, l => l.toUpperCase())}
                    </Typography>

                    <Box mt={2}>
                        <Typography variant="subtitle2" gutterBottom>Health</Typography>
                        <LinearProgress
                            variant="determinate"
                            value={(character.hp.current / character.hp.max) * 100}
                            sx={{ height: 8, borderRadius: 4, mb: 1 }}
                        />
                        <Typography variant="caption">
                            {character.hp.current}/{character.hp.max} HP
                        </Typography>
                    </Box>

                    <Grid container spacing={2} mt={1}>
                        <Grid item xs={6}>
                            <StatBox>
                                <Typography variant="caption">AC</Typography>
                                <Typography variant="h6">{character.ac}</Typography>
                            </StatBox>
                        </Grid>
                        <Grid item xs={6}>
                            <StatBox>
                                <Typography variant="caption">Init</Typography>
                                <Typography variant="h6">
                                    {formatModifier(character.initiative_bonus)}
                                </Typography>
                            </StatBox>
                        </Grid>
                    </Grid>
                </CardContent>
            </CharacterCard>
        );
    }

    return (
        <Box>
            <Typography variant="h6" gutterBottom>
                👤 Character Sheet
            </Typography>

            <CharacterCard>
                <CardContent>
                    <Typography variant="h5" gutterBottom>
                        {character.name}
                    </Typography>

                    <Typography variant="subtitle1" color="textSecondary" gutterBottom>
                        Level {character.level} {character.race.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())} {character.character_class.replace(/\b\w/g, l => l.toUpperCase())}
                    </Typography>

                    <Typography variant="body2" sx={{ mb: 2 }}>
                        {character.background}
                    </Typography>

                    {/* Health and Combat Stats */}
                    <Box mb={3}>
                        <Typography variant="h6" gutterBottom>Combat Stats</Typography>

                        <Box mb={2}>
                            <Typography variant="subtitle2" gutterBottom>Health</Typography>
                            <LinearProgress
                                variant="determinate"
                                value={(character.hp.current / character.hp.max) * 100}
                                sx={{ height: 12, borderRadius: 6, mb: 1 }}
                                color={character.hp.current <= character.hp.max * 0.25 ? 'error' :
                                    character.hp.current <= character.hp.max * 0.5 ? 'warning' : 'success'}
                            />
                            <Typography variant="body2">
                                {character.hp.current}/{character.hp.max} HP
                                {character.hp.temporary > 0 && ` (+${character.hp.temporary} temp)`}
                            </Typography>
                        </Box>

                        <Grid container spacing={2}>
                            <Grid item xs={4}>
                                <StatBox>
                                    <Typography variant="caption">Armor Class</Typography>
                                    <Typography variant="h5">{character.ac}</Typography>
                                </StatBox>
                            </Grid>
                            <Grid item xs={4}>
                                <StatBox>
                                    <Typography variant="caption">Initiative</Typography>
                                    <Typography variant="h5">
                                        {formatModifier(character.initiative_bonus)}
                                    </Typography>
                                </StatBox>
                            </Grid>
                            <Grid item xs={4}>
                                <StatBox>
                                    <Typography variant="caption">Speed</Typography>
                                    <Typography variant="h5">{character.speed} ft</Typography>
                                </StatBox>
                            </Grid>
                        </Grid>
                    </Box>

                    {/* Ability Scores */}
                    <Accordion>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="h6">Ability Scores</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Grid container spacing={2}>
                                {Object.entries(character.ability_scores).map(([ability, score]) => (
                                    <Grid item xs={6} sm={4} key={ability}>
                                        <StatBox>
                                            <Typography variant="caption">
                                                {ability.replace(/\b\w/g, l => l.toUpperCase())}
                                            </Typography>
                                            <Typography variant="h6">{score}</Typography>
                                            <Typography variant="caption">
                                                {formatModifier(getModifier(score))}
                                            </Typography>
                                        </StatBox>
                                    </Grid>
                                ))}
                            </Grid>
                        </AccordionDetails>
                    </Accordion>

                    {/* Proficiencies */}
                    <Accordion>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Typography variant="h6">Proficiencies</Typography>
                        </AccordionSummary>
                        <AccordionDetails>
                            <Box mb={2}>
                                <Typography variant="subtitle2" gutterBottom>
                                    Proficiency Bonus: +{getProficiencyBonus(character.level)}
                                </Typography>
                            </Box>

                            {character.proficiencies.skills.length > 0 && (
                                <Box mb={2}>
                                    <Typography variant="subtitle2" gutterBottom>Skills</Typography>
                                    <Box>
                                        {character.proficiencies.skills.map(skill => (
                                            <Chip
                                                key={skill}
                                                label={skill.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                                                size="small"
                                                sx={{ mr: 0.5, mb: 0.5 }}
                                            />
                                        ))}
                                    </Box>
                                </Box>
                            )}

                            {character.proficiencies.saves.length > 0 && (
                                <Box mb={2}>
                                    <Typography variant="subtitle2" gutterBottom>Saving Throws</Typography>
                                    <Box>
                                        {character.proficiencies.saves.map(save => (
                                            <Chip
                                                key={save}
                                                label={save.replace(/\b\w/g, l => l.toUpperCase())}
                                                size="small"
                                                color="primary"
                                                sx={{ mr: 0.5, mb: 0.5 }}
                                            />
                                        ))}
                                    </Box>
                                </Box>
                            )}
                        </AccordionDetails>
                    </Accordion>

                    {/* Conditions */}
                    {character.conditions.length > 0 && (
                        <Box mt={2}>
                            <Typography variant="subtitle2" gutterBottom>Active Conditions</Typography>
                            <Box>
                                {character.conditions.map(condition => (
                                    <Chip
                                        key={condition}
                                        label={condition}
                                        size="small"
                                        color="warning"
                                        sx={{ mr: 0.5, mb: 0.5 }}
                                    />
                                ))}
                            </Box>
                        </Box>
                    )}
                </CardContent>
            </CharacterCard>
        </Box>
    );
};

export default CharacterSheet;