// API service for backend communication

import axios, { AxiosResponse, AxiosInstance } from 'axios';
import { GameState, Character, CharacterCreationData, DiceRoll } from '../types/game';

class ApiService {
    private client: AxiosInstance;

    constructor() {
        // Determine the correct base URL based on the current domain
        let baseURL: string;
        
        const currentHost = window.location.hostname;
        
        if (currentHost === 'ednd.caav.me') {
            // Use the backend proxy domain
            baseURL = 'https://srv.ednd.caav.me/api';
        } else if (window.location.protocol === 'https:') {
            // If we're on HTTPS but not the expected domain, assume production
            baseURL = `${window.location.protocol}//${currentHost.replace('ednd', 'srv.ednd')}/api`;
        } else {
            // Local development
            baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
        }
        
        console.log(`🌐 API Base URL: ${baseURL}`);
        
        this.client = axios.create({
            baseURL,
            timeout: 30000,
            headers: {
                'Content-Type': 'application/json',
            },
        });

        // Add request interceptor for debugging
        this.client.interceptors.request.use(
            (config) => {
                console.log(`🌐 API Request: ${config.method?.toUpperCase()} ${config.url}`);
                return config;
            },
            (error) => {
                console.error('🌐 API Request Error:', error);
                return Promise.reject(error);
            }
        );
    }

    // Health check
    async healthCheck(): Promise<{ status: string; timestamp: string }> {
        const response = await this.client.get('/health');
        return response.data;
    }

    // Campaign management
    async getCampaigns(): Promise<string[]> {
        const response = await this.client.get('/campaigns');
        return response.data.campaigns;
    }

    async joinCampaign(campaignName: string, playerName: string): Promise<{
        player_id: string;
        campaign_name: string;
        player_name: string;
    }> {
        const response = await this.client.post(`/campaign/${campaignName}/join`, {
            player_name: playerName,
        });
        return response.data;
    }

    async getCampaignState(campaignName: string): Promise<GameState> {
        const response = await this.client.get(`/campaign/${campaignName}/state`);
        return response.data;
    }

    async createCampaign(campaignName: string): Promise<{ campaign_name: string; message: string }> {
        const response = await this.client.post('/campaigns', {
            campaign_name: campaignName,
        });
        return response.data;
    }

    // Character management
    async getCharacters(campaignName: string): Promise<Character[]> {
        const response = await this.client.get(`/campaign/${campaignName}/characters`);
        return response.data.characters;
    }

    async createCharacter(campaignName: string, characterData: CharacterCreationData): Promise<Character> {
        const response = await this.client.post(`/campaign/${campaignName}/characters`, characterData);
        return response.data.character;
    }

    // Dice rolling
    async rollDice(dice: string, playerId?: string): Promise<DiceRoll> {
        const response = await this.client.post('/roll', {
            dice,
            player_id: playerId,
        });
        return response.data;
    }

    // Settings management
    async getSettings(): Promise<{
        settings: any;
        ai_engine_info: string;
    }> {
        const response = await this.client.get('/settings');
        return response.data;
    }

    async updateSettings(settings: any): Promise<{
        message: string;
        updated_settings: string[];
        ai_engine_reinitialized: boolean;
    }> {
        const response = await this.client.post('/settings', settings);
        return response.data;
    }

    async testAIConnection(): Promise<{
        success: boolean;
        message?: string;
        error?: string;
        engine_info?: string;
        test_response?: string;
    }> {
        const response = await this.client.post('/settings/test-ai');
        return response.data;
    }

    async getAvailableModels(): Promise<{
        models: {
            ollama: string[];
            huggingface: string[];
        };
    }> {
        const response = await this.client.get('/settings/available-models');
        return response.data;
    }

    async resetSettings(section: string = 'all'): Promise<{
        message: string;
        ai_engine_reinitialized: boolean;
    }> {
        const response = await this.client.post('/settings/reset', { section });
        return response.data;
    }

    // Error handling
    handleError(error: any): string {
        if (error.response?.data?.error) {
            return error.response.data.error;
        }
        if (error.message) {
            return error.message;
        }
        return 'An unexpected error occurred';
    }
}

export default new ApiService();