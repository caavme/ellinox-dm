// Campaign selection and joining component

import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import {
    Box, TextField, Button, Typography, Card, CardContent,
    List, ListItem, ListItemText, Dialog, DialogTitle,
    DialogContent, DialogActions, Alert, Chip
} from '@mui/material';
import { Group as GroupIcon, Add as AddIcon } from '@mui/icons-material';
import ApiService from '../services/api';
import toast from 'react-hot-toast';

// Completely remove styled Box and use regular div
const LobbyContainer = styled.div`
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  color: white;
  padding: 20px;
  /* Ensure no conflicting styles */
  position: relative;
  overflow: visible;
`;

const LobbyWrapper = styled.div`
  max-width: 600px;
  margin: 0 auto;
  padding-top: 5vh;
  padding-bottom: 5vh;
  
  @media (max-width: 768px) {
    max-width: 95vw;
    padding-top: 2vh;
    padding-bottom: 2vh;
  }
`;

const LobbyCard = styled(Card)`
  background: rgba(0, 0, 0, 0.8) !important;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  width: 100%;
`;

const CampaignCard = styled(Card)`
  background: rgba(255, 255, 255, 0.1) !important;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2) !important;
    transform: translateY(-2px);
  }
`;

const CampaignListContainer = styled(Box)`
  max-height: 300px;
  overflow-y: auto;
  padding-right: 8px; /* Space for scrollbar */
  
  /* Custom scrollbar for campaign list */
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
  }
  
  &::-webkit-scrollbar-thumb:hover {
    background: rgba(255, 255, 255, 0.5);
  }
`;

interface CampaignLobbyProps {
    onJoinCampaign: (campaignName: string, playerName: string, playerId: string) => void;
}

const CampaignLobby: React.FC<CampaignLobbyProps> = ({ onJoinCampaign }) => {
    const [campaigns, setCampaigns] = useState<string[]>([]);
    const [playerName, setPlayerName] = useState('');
    const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [newCampaignName, setNewCampaignName] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadCampaigns();
    }, []);

    const loadCampaigns = async () => {
        try {
            const campaignList = await ApiService.getCampaigns();
            setCampaigns(campaignList);
        } catch (error) {
            console.error('Error loading campaigns:', error);
            toast.error('Failed to load campaigns');
        }
    };

    const handleJoinCampaign = async () => {
        if (!selectedCampaign || !playerName.trim()) {
            toast.error('Please enter your name and select a campaign');
            return;
        }

        setLoading(true);
        try {
            const result = await ApiService.joinCampaign(selectedCampaign, playerName.trim());
            onJoinCampaign(result.campaign_name, result.player_name, result.player_id);
            toast.success(`Joined ${selectedCampaign}!`);
        } catch (error) {
            console.error('Error joining campaign:', error);
            toast.error(ApiService.handleError(error));
        } finally {
            setLoading(false);
        }
    };

    const handleCreateCampaign = async () => {
        if (!newCampaignName.trim()) {
            toast.error('Please enter a campaign name');
            return;
        }

        setLoading(true);
        try {
            await ApiService.createCampaign(newCampaignName.trim());
            await loadCampaigns(); // Refresh the campaign list
            setSelectedCampaign(newCampaignName.trim());
            setCreateDialogOpen(false);
            setNewCampaignName('');
            toast.success('Campaign created successfully!');
        } catch (error) {
            console.error('Error creating campaign:', error);
            toast.error(ApiService.handleError(error));
        } finally {
            setLoading(false);
        }
    };

    return (
        <LobbyContainer>
            <LobbyWrapper>
                <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.5 }}
                >
                    <LobbyCard>
                        <CardContent sx={{ p: 4 }}>
                            <Box textAlign="center" mb={4}>
                                <Typography variant="h3" component="h1" gutterBottom>
                                    🎲 Ellinox DM
                                </Typography>
                                <Typography variant="h6" color="textSecondary">
                                    AI-Powered Multiplayer D&D
                                </Typography>
                            </Box>

                            {/* Player Name Input */}
                            <TextField
                                fullWidth
                                label="Your Name"
                                value={playerName}
                                onChange={(e) => setPlayerName(e.target.value)}
                                variant="outlined"
                                sx={{
                                    mb: 3,
                                    '& .MuiOutlinedInput-root': {
                                        backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                        color: 'white',
                                        '& fieldset': {
                                            borderColor: 'rgba(255, 255, 255, 0.3)',
                                        },
                                    },
                                    '& .MuiInputLabel-root': {
                                        color: 'rgba(255, 255, 255, 0.7)',
                                    },
                                }}
                            />

                            {/* Campaign Selection */}
                            <Box mb={3}>
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                                    <Typography variant="h6">Select Campaign</Typography>
                                    <Button
                                        variant="outlined"
                                        startIcon={<AddIcon />}
                                        onClick={() => setCreateDialogOpen(true)}
                                        sx={{
                                            borderColor: 'rgba(255, 255, 255, 0.3)',
                                            color: 'white',
                                        }}
                                    >
                                        Create New
                                    </Button>
                                </Box>

                                {campaigns.length === 0 ? (
                                    <Alert severity="info" sx={{ backgroundColor: 'rgba(33, 150, 243, 0.2)' }}>
                                        No campaigns available. Create one to get started!
                                    </Alert>
                                ) : (
                                    <CampaignListContainer>
                                        {campaigns.map((campaign) => (
                                            <CampaignCard
                                                key={campaign}
                                                onClick={() => setSelectedCampaign(campaign)}
                                                sx={{
                                                    border: selectedCampaign === campaign
                                                        ? '2px solid #2196f3'
                                                        : '1px solid transparent',
                                                }}
                                            >
                                                <CardContent sx={{ py: 2 }}>
                                                    <Box display="flex" alignItems="center" justifyContent="space-between">
                                                        <Box display="flex" alignItems="center">
                                                            <GroupIcon sx={{ mr: 1 }} />
                                                            <Typography variant="h6">{campaign}</Typography>
                                                        </Box>
                                                        {selectedCampaign === campaign && (
                                                            <Chip label="Selected" color="primary" size="small" />
                                                        )}
                                                    </Box>
                                                </CardContent>
                                            </CampaignCard>
                                        ))}
                                    </CampaignListContainer>
                                )}
                            </Box>

                            {/* Join Button */}
                            <Button
                                fullWidth
                                variant="contained"
                                size="large"
                                onClick={handleJoinCampaign}
                                disabled={!selectedCampaign || !playerName.trim() || loading}
                                sx={{
                                    py: 2,
                                    backgroundColor: '#2196f3',
                                    '&:hover': { backgroundColor: '#1976d2' },
                                }}
                            >
                                {loading ? 'Joining...' : 'Join Campaign'}
                            </Button>
                        </CardContent>
                    </LobbyCard>
                </motion.div>
            </LobbyWrapper>

            {/* Create Campaign Dialog */}
            <Dialog
                open={createDialogOpen}
                onClose={() => setCreateDialogOpen(false)}
                PaperProps={{
                    sx: {
                        backgroundColor: 'rgba(0, 0, 0, 0.9)',
                        color: 'white',
                    }
                }}
            >
                <DialogTitle>Create New Campaign</DialogTitle>
                <DialogContent>
                    <TextField
                        fullWidth
                        label="Campaign Name"
                        value={newCampaignName}
                        onChange={(e) => setNewCampaignName(e.target.value)}
                        variant="outlined"
                        sx={{
                            mt: 1,
                            '& .MuiOutlinedInput-root': {
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                color: 'white',
                                '& fieldset': {
                                    borderColor: 'rgba(255, 255, 255, 0.3)',
                                },
                            },
                            '& .MuiInputLabel-root': {
                                color: 'rgba(255, 255, 255, 0.7)',
                            },
                        }}
                        onKeyPress={(e) => e.key === 'Enter' && handleCreateCampaign()}
                    />
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setCreateDialogOpen(false)}>Cancel</Button>
                    <Button
                        onClick={handleCreateCampaign}
                        variant="contained"
                        disabled={!newCampaignName.trim() || loading}
                    >
                        {loading ? 'Creating...' : 'Create'}
                    </Button>
                </DialogActions>
            </Dialog>
        </LobbyContainer>
    );
};

export default CampaignLobby;