// Game state type definitions

export interface AbilityScores {
    strength: number;
    dexterity: number;
    constitution: number;
    intelligence: number;
    wisdom: number;
    charisma: number;
}

export interface Character {
    id: string;
    name: string;
    race: string;
    character_class: string;
    background: string;
    level: number;
    experience: number;
    ability_scores: AbilityScores;
    hp: {
        current: number;
        max: number;
        temporary: number;
    };
    ac: number;
    initiative_bonus: number;
    speed: number;
    conditions: string[];
    proficiencies: {
        skills: string[];
        saves: string[];
    };
}

export interface NPC {
    id: string;
    name: string;
    description: string;
    personality: string;
    attitude: string;
    quest_giver: boolean;
    merchant: boolean;
}

export interface Quest {
    id: string;
    title: string;
    description: string;
    objectives: string[];
    completed_objectives: boolean[];
    status: string;
    level_requirement: number;
    rewards: {
        xp: number;
        gp: number;
    };
}

export interface Location {
    id: string;
    name: string;
    description: string;
    features: string[];
    connections: { [direction: string]: string };
}

export interface CombatState {
    active: boolean;
    current_turn: string | null;
    round: number;
    initiative_order: [string, number][];
}

export interface Player {
    id: string;
    name: string;
    socket_id: string;
    character_id: string | null;
    is_dm: boolean;
    connected_at: string;
    last_activity: string;
}

export interface GameState {
    campaign_name: string;
    location: Location;
    characters: Character[];
    npcs: NPC[];
    quests: {
        available: Quest[];
        active: Quest[];
    };
    combat: CombatState;
    players: Player[];
    timestamp: string;
}

export interface DiceRoll {
    player_id?: string;
    dice: string;
    rolls: number[];
    modifier: number;
    total: number;
    critical: boolean;
    fumble: boolean;
    timestamp: string;
}

export interface GameMessage {
    id: string;
    type: 'action' | 'dm_response' | 'system' | 'dice_roll' | 'combat';
    player_id?: string;
    player_name?: string;
    content: string;
    timestamp: string;
    data?: any;
}

export interface CharacterCreationData {
    name: string;
    race: string;
    character_class: string;
    background?: string;
    strength?: number;
    dexterity?: number;
    constitution?: number;
    intelligence?: number;
    wisdom?: number;
    charisma?: number;
}

export const RACES = [
    'human', 'elf', 'dwarf', 'halfling', 'dragonborn',
    'gnome', 'half_elf', 'half_orc', 'tiefling'
];

export const CHARACTER_CLASSES = [
    'barbarian', 'bard', 'cleric', 'druid', 'fighter',
    'monk', 'paladin', 'ranger', 'rogue', 'sorcerer',
    'warlock', 'wizard'
];