// Chat panel for game interactions

import React, { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Box, TextField, IconButton, Typography, Paper,
    InputAdornment, Chip
} from '@mui/material';
import { Send as SendIcon, Casino as DiceIcon } from '@mui/icons-material';
import { GameMessage } from '../types/game';

const ChatContainer = styled(Box)`
  height: calc(100% - 100px);
  display: flex;
  flex-direction: column;
`;

const MessagesContainer = styled(Box)`
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  margin-bottom: 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.2);
  min-height: 300px;
  
  &::-webkit-scrollbar {
    width: 6px;
  }
  
  &::-webkit-scrollbar-track {
    background: rgba(255, 255, 255, 0.1);
  }
  
  &::-webkit-scrollbar-thumb {
    background: rgba(255, 255, 255, 0.3);
    border-radius: 3px;
  }
`;

const MessageBubble = styled(motion.div)<{ $type: string; $isOwn?: boolean }>`
  margin: 8px 0;
  padding: 12px 16px;
  border-radius: 12px;
  max-width: 80%;
  word-wrap: break-word;
  
  ${props => {
        switch (props.$type) {
            case 'action':
                return `
          background: linear-gradient(135deg, #4682B4 0%, #5B8DB8 100%);
          margin-left: ${props.$isOwn ? 'auto' : '0'};
          margin-right: ${props.$isOwn ? '0' : 'auto'};
          color: white;
        `;
            case 'dm_response':
                return `
          background: linear-gradient(135deg, #8B4513 0%, #A0522D 100%);
          border-left: 4px solid #D2691E;
          color: white;
        `;
            case 'dice_roll':
                return `
          background: linear-gradient(135deg, #FFD700 0%, #FFA500 100%);
          color: #333;
          text-align: center;
        `;
            case 'system':
                return `
          background: rgba(128, 128, 128, 0.3);
          color: #ccc;
          text-align: center;
          font-style: italic;
        `;
            case 'combat':
                return `
          background: linear-gradient(135deg, #DC143C 0%, #B22222 100%);
          border-left: 4px solid #FF4500;
          color: white;
        `;
            default:
                return `
          background: rgba(255, 255, 255, 0.1);
          color: white;
        `;
        }
    }}
`;

const InputContainer = styled(Box)`
  display: flex;
  gap: 8px;
  align-items: flex-end;
`;

const ExampleActions = styled(Box)`
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-bottom: 8px;
`;

interface ChatPanelProps {
    messages: GameMessage[];
    pendingAction?: string | null;  // Add this prop
    onSendAction: (action: string) => void;
    playerName: string;
}

const ChatPanel: React.FC<ChatPanelProps> = ({
    messages,
    pendingAction,  // Add this prop
    onSendAction,
    playerName,
}) => {
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-scroll to bottom on new messages or pending changes
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, pendingAction]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (inputValue.trim()) {
            onSendAction(inputValue.trim());
            setInputValue('');
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSubmit(e);
        }
    };

    const handleExampleClick = (action: string) => {
        setInputValue(action);
    };

    const formatTimestamp = (timestamp: string) => {
        return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    const renderMessage = (message: GameMessage) => {
        const isOwn = message.player_name === playerName;

        return (
            <MessageBubble
                key={message.id}
                $type={message.type}
                $isOwn={isOwn}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
            >
                <Box>
                    {/* Message header */}
                    {(message.player_name && message.type !== 'system') && (
                        <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                            <Typography variant="caption" fontWeight="bold">
                                {message.type === 'dm_response' ? '🎭 DM' :
                                    message.type === 'dice_roll' ? '🎲' :
                                        `👤 ${message.player_name}`}
                            </Typography>
                            <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                {formatTimestamp(message.timestamp)}
                            </Typography>
                        </Box>
                    )}

                    {/* Message content */}
                    <Typography
                        variant="body2"
                        component="div"
                        sx={{
                            whiteSpace: 'pre-wrap',
                            lineHeight: 1.4
                        }}
                    >
                        {message.content}
                    </Typography>

                    {/* Additional data for specific message types */}
                    {message.type === 'dice_roll' && message.data && (
                        <Box mt={1} display="flex" justifyContent="center" gap={1}>
                            {message.data.critical && (
                                <Chip label="Critical!" size="small" color="success" />
                            )}
                            {message.data.fumble && (
                                <Chip label="Fumble!" size="small" color="error" />
                            )}
                        </Box>
                    )}
                </Box>
            </MessageBubble>
        );
    };

    // Example actions for new players
    const exampleActions = [
        "I talk to the tavern keeper",
        "I examine the door",
        "I cast a spell",
        "I attack with my sword",
        "I try to hide",
    ];

    return (
        <ChatContainer>
            <MessagesContainer>
                <AnimatePresence>
                    {messages.map(renderMessage)}
                    
                    {/* Show pending action */}
                    {pendingAction && (
                        <MessageBubble
                            key="pending"
                            $type="action"
                            $isOwn={true}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 0.7, y: 0 }}
                            transition={{ duration: 0.3 }}
                        >
                            <Box>
                                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
                                    <Typography variant="caption" fontWeight="bold">
                                        👤 {playerName}
                                    </Typography>
                                    <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                        sending...
                                    </Typography>
                                </Box>
                                <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                                    {pendingAction}
                                </Typography>
                            </Box>
                        </MessageBubble>
                    )}
                    
                    {/* Show "DM is thinking..." when there's a pending action */}
                    {pendingAction && (
                        <MessageBubble
                            key="dm-thinking"
                            $type="dm_response"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 0.7, y: 0 }}
                            transition={{ duration: 0.3, delay: 0.5 }}
                        >
                            <Box>
                                <Typography variant="caption" fontWeight="bold" sx={{ mb: 1, display: 'block' }}>
                                    🎭 DM
                                </Typography>
                                <Typography variant="body2" sx={{ fontStyle: 'italic' }}>
                                    <span>🤔 The DM is considering your action</span>
                                    <motion.span
                                        animate={{ opacity: [1, 0, 1] }}
                                        transition={{ duration: 1.5, repeat: Infinity }}
                                    >
                                        ...
                                    </motion.span>
                                </Typography>
                            </Box>
                        </MessageBubble>
                    )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
            </MessagesContainer>

            {/* Example actions for guidance */}
            {messages.length <= 2 && (
                <Box mb={1}>
                    <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', mb: 1 }}>
                        💡 Try these example actions:
                    </Typography>
                    <ExampleActions>
                        {exampleActions.map((action, index) => (
                            <Chip
                                key={index}
                                label={action}
                                size="small"
                                variant="outlined"
                                onClick={() => handleExampleClick(action)}
                                sx={{
                                    cursor: 'pointer',
                                    '&:hover': {
                                        backgroundColor: 'rgba(255, 255, 255, 0.1)'
                                    }
                                }}
                            />
                        ))}
                    </ExampleActions>
                </Box>
            )}

            <form onSubmit={handleSubmit}>
                <InputContainer>
                    <TextField
                        fullWidth
                        multiline
                        maxRows={3}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Describe what you want to do... (e.g., 'I talk to the guard' or 'I search the room')"
                        variant="outlined"
                        size="small"
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                                color: 'white',
                                '& fieldset': {
                                    borderColor: 'rgba(255, 255, 255, 0.3)',
                                },
                                '&:hover fieldset': {
                                    borderColor: 'rgba(255, 255, 255, 0.5)',
                                },
                                '&.Mui-focused fieldset': {
                                    borderColor: '#2196f3',
                                },
                            },
                            '& .MuiInputBase-input::placeholder': {
                                color: 'rgba(255, 255, 255, 0.7)',
                                opacity: 1,
                            },
                        }}
                        InputProps={{
                            endAdornment: (
                                <InputAdornment position="end">
                                    <IconButton
                                        type="submit"
                                        disabled={!inputValue.trim()}
                                        sx={{ color: 'white' }}
                                    >
                                        <SendIcon />
                                    </IconButton>
                                </InputAdornment>
                            ),
                        }}
                    />
                </InputContainer>
            </form>
        </ChatContainer>
    );
};

export default ChatPanel;