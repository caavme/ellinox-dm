// NPC interaction dialog component

import React, { useState } from 'react';
import {
    Dialog, DialogTitle, DialogContent, DialogActions,
    TextField, Button, Typography, Box, Chip, Avatar
} from '@mui/material';
import { NPC } from '../types/game';

interface NPCDialogProps {
    open: boolean;
    onClose: () => void;
    npc: NPC | null;
    onSendMessage: (message: string) => void;
}

const NPCDialog: React.FC<NPCDialogProps> = ({
    open,
    onClose,
    npc,
    onSendMessage,
}) => {
    const [message, setMessage] = useState('');

    const handleSendMessage = () => {
        if (message.trim() && npc) {
            onSendMessage(`I talk to ${npc.name}: "${message.trim()}"`);
            setMessage('');
            onClose();
        }
    };

    if (!npc) return null;

    const getAttitudeColor = (attitude: string) => {
        switch (attitude) {
            case 'friendly': return 'success';
            case 'hostile': return 'error';
            case 'neutral': return 'default';
            default: return 'default';
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{
                sx: {
                    backgroundColor: 'rgba(0, 0, 0, 0.9)',
                    color: 'white',
                }
            }}
        >
            <DialogTitle>
                <Box display="flex" alignItems="center" gap={2}>
                    <Avatar sx={{ bgcolor: 'primary.main' }}>
                        {npc.name[0].toUpperCase()}
                    </Avatar>
                    <Box>
                        <Typography variant="h6">{npc.name}</Typography>
                        <Box display="flex" gap={1} mt={0.5}>
                            <Chip
                                label={npc.attitude}
                                size="small"
                                color={getAttitudeColor(npc.attitude) as any}
                            />
                            {npc.quest_giver && (
                                <Chip label="Quest Giver" size="small" color="primary" />
                            )}
                            {npc.merchant && (
                                <Chip label="Merchant" size="small" color="secondary" />
                            )}
                        </Box>
                    </Box>
                </Box>
            </DialogTitle>

            <DialogContent>
                <Typography variant="body2" paragraph sx={{ fontStyle: 'italic' }}>
                    {npc.description}
                </Typography>

                {npc.personality && (
                    <Typography variant="body2" paragraph>
                        <strong>Personality:</strong> {npc.personality}
                    </Typography>
                )}

                <TextField
                    fullWidth
                    multiline
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={`What do you say to ${npc.name}?`}
                    variant="outlined"
                    sx={{
                        mt: 2,
                        '& .MuiOutlinedInput-root': {
                            backgroundColor: 'rgba(255, 255, 255, 0.1)',
                            color: 'white',
                            '& fieldset': {
                                borderColor: 'rgba(255, 255, 255, 0.3)',
                            },
                        },
                    }}
                    onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendMessage();
                        }
                    }}
                />
            </DialogContent>

            <DialogActions>
                <Button onClick={onClose}>
                    Cancel
                </Button>
                <Button
                    onClick={handleSendMessage}
                    variant="contained"
                    disabled={!message.trim()}
                >
                    Speak
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default NPCDialog;