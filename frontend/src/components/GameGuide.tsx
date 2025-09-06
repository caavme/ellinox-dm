// Game guide and help component

import React, { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    Button, Box, Typography, Stepper, Step, StepLabel,
    StepContent, Card, CardContent, Chip, List, ListItem,
    ListItemIcon, ListItemText, Divider
} from '@mui/material';
import {
    Person as CharacterIcon,
    Chat as ChatIcon,
    Casino as DiceIcon,
    GpsFixed as CombatIcon,
    Visibility as ExploreIcon,
    QuestionAnswer as ActionIcon,
    InfoOutlined as InfoIcon
} from '@mui/icons-material';

interface GameGuideProps {
    open: boolean;
    onClose: () => void;
    showStep?: number;
}

const GameGuide: React.FC<GameGuideProps> = ({
    open,
    onClose,
    showStep = 0
}) => {
    const [activeStep, setActiveStep] = useState(showStep);

    const steps = [
        {
            label: 'Welcome to Ellinox DM!',
            content: (
                <Box>
                    <Typography paragraph>
                        Welcome to your AI-powered D&D adventure! This is an intelligent Dungeon Master 
                        that will guide you through epic quests and adventures.
                    </Typography>
                    <Card sx={{ bgcolor: 'rgba(33, 150, 243, 0.1)', mb: 2 }}>
                        <CardContent>
                            <Typography variant="h6" gutterBottom>
                                🎭 Your AI Dungeon Master
                            </Typography>
                            <Typography variant="body2">
                                The AI DM will respond to your actions, create encounters, manage NPCs, 
                                and tell an engaging story based on your choices.
                            </Typography>
                        </CardContent>
                    </Card>
                </Box>
            )
        },
        {
            label: 'Create Your Character',
            content: (
                <Box>
                    <Typography paragraph>
                        Every great adventure starts with a hero. Create your character to begin your journey.
                    </Typography>
                    <Box display="flex" alignItems="center" mb={2}>
                        <CharacterIcon sx={{ mr: 1, color: 'primary.main' }} />
                        <Typography>
                            Click the <strong>"Create"</strong> button in the Party section (left panel) to make your character
                        </Typography>
                    </Box>
                    <List dense>
                        <ListItem>
                            <ListItemText 
                                primary="Choose your race and class"
                                secondary="Human Fighter, Elf Wizard, Dwarf Cleric, etc."
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Set your ability scores"
                                secondary="Strength, Dexterity, Constitution, Intelligence, Wisdom, Charisma"
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Give them a name and background"
                                secondary="This helps the AI understand your character's personality"
                            />
                        </ListItem>
                    </List>
                </Box>
            )
        },
        {
            label: 'Taking Actions',
            content: (
                <Box>
                    <Typography paragraph>
                        In D&D, you describe what your character wants to do, and the DM responds with what happens.
                    </Typography>
                    
                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                        Quick Actions (Blue Buttons)
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemIcon><ExploreIcon /></ListItemIcon>
                            <ListItemText primary="Look Around" secondary="Examine your surroundings" />
                        </ListItem>
                        <ListItem>
                            <ListItemIcon><ActionIcon /></ListItemIcon>
                            <ListItemText primary="Search" secondary="Look for hidden things" />
                        </ListItem>
                        <ListItem>
                            <ListItemIcon><ActionIcon /></ListItemIcon>
                            <ListItemText primary="Listen" secondary="Listen for sounds" />
                        </ListItem>
                        <ListItem>
                            <ListItemIcon><CombatIcon /></ListItemIcon>
                            <ListItemText primary="Check for Traps" secondary="Look for dangers" />
                        </ListItem>
                    </List>

                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                        Custom Actions (Text Input)
                    </Typography>
                    <Typography paragraph>
                        Type anything you want to do in the text box at the bottom of the chat:
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemText primary='"I talk to the tavern keeper"' />
                        </ListItem>
                        <ListItem>
                            <ListItemText primary='"I cast a spell on the door"' />
                        </ListItem>
                        <ListItem>
                            <ListItemText primary='"I attack the goblin with my sword"' />
                        </ListItem>
                        <ListItem>
                            <ListItemText primary='"I try to pick the lock"' />
                        </ListItem>
                    </List>
                </Box>
            )
        },
        {
            label: 'Rolling Dice',
            content: (
                <Box>
                    <Typography paragraph>
                        D&D uses dice to determine the outcome of uncertain actions. Use the dice roller on the right panel.
                    </Typography>
                    
                    <Typography variant="h6" gutterBottom>
                        Common Dice Rolls
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemIcon><DiceIcon /></ListItemIcon>
                            <ListItemText 
                                primary="d20 - Twenty-sided die" 
                                secondary="Used for most skill checks, attacks, and saves" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemIcon><DiceIcon /></ListItemIcon>
                            <ListItemText 
                                primary="d6, d8, d10, d12 - Damage dice" 
                                secondary="Used for weapon and spell damage" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemIcon><DiceIcon /></ListItemIcon>
                            <ListItemText 
                                primary="Modifiers: 1d20+5" 
                                secondary="Add your character's bonuses to rolls" 
                            />
                        </ListItem>
                    </List>

                    <Card sx={{ bgcolor: 'rgba(255, 193, 7, 0.1)', mt: 2 }}>
                        <CardContent>
                            <Typography variant="body2">
                                <strong>Tip:</strong> The AI DM will often tell you when to roll dice, 
                                but you can also roll anytime to see what happens with your actions!
                            </Typography>
                        </CardContent>
                    </Card>
                </Box>
            )
        },
        {
            label: 'Combat',
            content: (
                <Box>
                    <Typography paragraph>
                        When combat starts, characters take turns based on initiative (Dexterity + d20).
                    </Typography>
                    
                    <Typography variant="h6" gutterBottom>
                        Combat Actions
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemText 
                                primary="Attack" 
                                secondary='Roll 1d20 + attack bonus to hit, then roll damage' 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Cast a Spell" 
                                secondary='Use magic abilities (consumes spell slots)' 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Move" 
                                secondary='Move up to your speed (usually 30 feet)' 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Use Item" 
                                secondary='Drink a potion, use equipment, etc.' 
                            />
                        </ListItem>
                    </List>

                    <Card sx={{ bgcolor: 'rgba(244, 67, 54, 0.1)', mt: 2 }}>
                        <CardContent>
                            <Typography variant="body2">
                                <strong>Combat Tips:</strong> Describe what you want to do, and the AI DM 
                                will guide you through the dice rolls and determine the results.
                            </Typography>
                        </CardContent>
                    </Card>
                </Box>
            )
        },
        {
            label: 'Understanding the Interface',
            content: (
                <Box>
                    <Typography variant="h6" gutterBottom>
                        Left Panel - Game Information
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemText 
                                primary="Current Location" 
                                secondary="Where you are and what's around you" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Party" 
                                secondary="Your characters and their health/status" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="NPCs Present" 
                                secondary="Characters you can interact with" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Online Players" 
                                secondary="Other players in your campaign" 
                            />
                        </ListItem>
                    </List>

                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                        Center Panel - Chat & Actions
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemText 
                                primary="Action Buttons" 
                                secondary="Quick actions for common things" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Chat Messages" 
                                secondary="Your actions and the DM's responses" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Text Input" 
                                secondary="Type what you want to do" 
                            />
                        </ListItem>
                    </List>

                    <Typography variant="h6" gutterBottom sx={{ mt: 2 }}>
                        Right Panel - Tools
                    </Typography>
                    <List dense>
                        <ListItem>
                            <ListItemText 
                                primary="Dice Roller" 
                                secondary="Roll any dice you need" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Character Sheet" 
                                secondary="Your character's stats and abilities" 
                            />
                        </ListItem>
                        <ListItem>
                            <ListItemText 
                                primary="Quests" 
                                secondary="Active and available quests" 
                            />
                        </ListItem>
                    </List>
                </Box>
            )
        }
    ];

    const handleNext = () => {
        setActiveStep((prevActiveStep) => prevActiveStep + 1);
    };

    const handleBack = () => {
        setActiveStep((prevActiveStep) => prevActiveStep - 1);
    };

    const handleReset = () => {
        setActiveStep(0);
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            PaperProps={{
                sx: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    color: 'white',
                    maxHeight: '90vh'
                }
            }}
        >
            <DialogTitle sx={{ display: 'flex', alignItems: 'center' }}>
                <InfoIcon sx={{ mr: 1 }} />
                How to Play D&D with Ellinox DM
            </DialogTitle>
            
            <DialogContent sx={{ minHeight: 500 }}>
                <Stepper activeStep={activeStep} orientation="vertical">
                    {steps.map((step, index) => (
                        <Step key={step.label}>
                            <StepLabel>
                                {step.label}
                            </StepLabel>
                            <StepContent>
                                {step.content}
                                <Box sx={{ mb: 2 }}>
                                    <Button
                                        variant="contained"
                                        onClick={handleNext}
                                        sx={{ mt: 1, mr: 1 }}
                                        disabled={index === steps.length - 1}
                                    >
                                        {index === steps.length - 1 ? 'Finish' : 'Next'}
                                    </Button>
                                    <Button
                                        disabled={index === 0}
                                        onClick={handleBack}
                                        sx={{ mt: 1, mr: 1 }}
                                    >
                                        Back
                                    </Button>
                                </Box>
                            </StepContent>
                        </Step>
                    ))}
                </Stepper>
                
                {activeStep === steps.length && (
                    <Card sx={{ mt: 2, bgcolor: 'rgba(76, 175, 80, 0.1)' }}>
                        <CardContent>
                            <Typography variant="h6" gutterBottom>
                                🎉 You're Ready to Adventure!
                            </Typography>
                            <Typography paragraph>
                                You now know the basics of playing D&D with Ellinox DM. 
                                Start by creating a character, then begin exploring and taking actions.
                            </Typography>
                            <Typography variant="body2" sx={{ opacity: 0.8 }}>
                                Remember: D&D is about creativity and storytelling. Don't be afraid to try new things!
                            </Typography>
                            <Box sx={{ mt: 2 }}>
                                <Button variant="outlined" onClick={handleReset} sx={{ mr: 1 }}>
                                    Review Guide
                                </Button>
                                <Button variant="contained" onClick={onClose}>
                                    Start Playing!
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default GameGuide;