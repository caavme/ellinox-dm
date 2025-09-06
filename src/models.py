
"""
Data models for characters, NPCs, items, and game entities
"""

from dataclasses import dataclass, field
from typing import Dict, List, Optional, Any
from enum import Enum
import uuid


class CharacterClass(Enum):
    """D&D 5e character classes."""
    BARBARIAN = "barbarian"
    BARD = "bard"
    CLERIC = "cleric"
    DRUID = "druid"
    FIGHTER = "fighter"
    MONK = "monk"
    PALADIN = "paladin"
    RANGER = "ranger"
    ROGUE = "rogue"
    SORCERER = "sorcerer"
    WARLOCK = "warlock"
    WIZARD = "wizard"


class Race(Enum):
    """D&D 5e races."""
    HUMAN = "human"
    ELF = "elf"
    DWARF = "dwarf"
    HALFLING = "halfling"
    DRAGONBORN = "dragonborn"
    GNOME = "gnome"
    HALF_ELF = "half_elf"
    HALF_ORC = "half_orc"
    TIEFLING = "tiefling"


class ItemType(Enum):
    """Types of items."""
    WEAPON = "weapon"
    ARMOR = "armor"
    SHIELD = "shield"
    TOOL = "tool"
    CONSUMABLE = "consumable"
    TREASURE = "treasure"
    MISC = "misc"


@dataclass
class AbilityScores:
    """Character ability scores."""
    strength: int = 10
    dexterity: int = 10
    constitution: int = 10
    intelligence: int = 10
    wisdom: int = 10
    charisma: int = 10
    
    def to_dict(self) -> Dict[str, int]:
        return {
            "strength": self.strength,
            "dexterity": self.dexterity,
            "constitution": self.constitution,
            "intelligence": self.intelligence,
            "wisdom": self.wisdom,
            "charisma": self.charisma
        }


@dataclass
class Item:
    """Represents an item in the game."""
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ""
    description: str = ""
    item_type: ItemType = ItemType.MISC
    weight: float = 0.0
    value_gp: int = 0
    quantity: int = 1
    properties: Dict[str, Any] = field(default_factory=dict)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "item_type": self.item_type.value,
            "weight": self.weight,
            "value_gp": self.value_gp,
            "quantity": self.quantity,
            "properties": self.properties
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Item':
        return cls(
            id=data.get("id", str(uuid.uuid4())),
            name=data.get("name", ""),
            description=data.get("description", ""),
            item_type=ItemType(data.get("item_type", "misc")),
            weight=data.get("weight", 0.0),
            value_gp=data.get("value_gp", 0),
            quantity=data.get("quantity", 1),
            properties=data.get("properties", {})
        )


@dataclass
class Character:
    """Represents a player character."""
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ""
    race: Race = Race.HUMAN
    character_class: CharacterClass = CharacterClass.FIGHTER
    background: str = ""
    level: int = 1
    experience: int = 0
    
    # Ability scores
    ability_scores: AbilityScores = field(default_factory=AbilityScores)
    
    # Health and resources
    max_hp: int = 10
    current_hp: int = 10
    temporary_hp: int = 0
    hit_dice: str = "1d10"
    
    # Combat stats
    armor_class: int = 10
    initiative_bonus: int = 0
    speed: int = 30
    
    # Proficiencies
    skill_proficiencies: List[str] = field(default_factory=list)
    save_proficiencies: List[str] = field(default_factory=list)
    weapon_proficiencies: List[str] = field(default_factory=list)
    armor_proficiencies: List[str] = field(default_factory=list)
    language_proficiencies: List[str] = field(default_factory=list)
    
    # Inventory
    inventory: List[Item] = field(default_factory=list)
    equipped_items: Dict[str, str] = field(default_factory=dict)  # slot -> item_id
    
    # Conditions and status
    conditions: List[str] = field(default_factory=list)
    notes: str = ""
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "race": self.race.value,
            "character_class": self.character_class.value,
            "background": self.background,
            "level": self.level,
            "experience": self.experience,
            "ability_scores": self.ability_scores.to_dict(),
            "max_hp": self.max_hp,
            "current_hp": self.current_hp,
            "temporary_hp": self.temporary_hp,
            "hit_dice": self.hit_dice,
            "armor_class": self.armor_class,
            "initiative_bonus": self.initiative_bonus,
            "speed": self.speed,
            "skill_proficiencies": self.skill_proficiencies,
            "save_proficiencies": self.save_proficiencies,
            "weapon_proficiencies": self.weapon_proficiencies,
            "armor_proficiencies": self.armor_proficiencies,
            "language_proficiencies": self.language_proficiencies,
            "inventory": [item.to_dict() for item in self.inventory],
            "equipped_items": self.equipped_items,
            "conditions": self.conditions,
            "notes": self.notes
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Character':
        ability_scores_data = data.get("ability_scores", {})
        ability_scores = AbilityScores(**ability_scores_data)
        
        inventory = [Item.from_dict(item_data) for item_data in data.get("inventory", [])]
        
        return cls(
            id=data.get("id", str(uuid.uuid4())),
            name=data.get("name", ""),
            race=Race(data.get("race", "human")),
            character_class=CharacterClass(data.get("character_class", "fighter")),
            background=data.get("background", ""),
            level=data.get("level", 1),
            experience=data.get("experience", 0),
            ability_scores=ability_scores,
            max_hp=data.get("max_hp", 10),
            current_hp=data.get("current_hp", 10),
            temporary_hp=data.get("temporary_hp", 0),
            hit_dice=data.get("hit_dice", "1d10"),
            armor_class=data.get("armor_class", 10),
            initiative_bonus=data.get("initiative_bonus", 0),
            speed=data.get("speed", 30),
            skill_proficiencies=data.get("skill_proficiencies", []),
            save_proficiencies=data.get("save_proficiencies", []),
            weapon_proficiencies=data.get("weapon_proficiencies", []),
            armor_proficiencies=data.get("armor_proficiencies", []),
            language_proficiencies=data.get("language_proficiencies", []),
            inventory=inventory,
            equipped_items=data.get("equipped_items", {}),
            conditions=data.get("conditions", []),
            notes=data.get("notes", "")
        )


@dataclass
class NPC:
    """Represents a non-player character."""
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ""
    description: str = ""
    personality: str = ""
    location: str = ""
    
    # Combat stats (for hostile NPCs)
    level: int = 1
    max_hp: int = 10
    current_hp: int = 10
    armor_class: int = 10
    ability_scores: AbilityScores = field(default_factory=AbilityScores)
    
    # Relationships and flags
    faction: str = ""
    attitude: str = "neutral"  # friendly, neutral, hostile
    quest_giver: bool = False
    merchant: bool = False
    
    # Dialogue and interaction
    dialogue_options: List[str] = field(default_factory=list)
    inventory: List[Item] = field(default_factory=list)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "personality": self.personality,
            "location": self.location,
            "level": self.level,
            "max_hp": self.max_hp,
            "current_hp": self.current_hp,
            "armor_class": self.armor_class,
            "ability_scores": self.ability_scores.to_dict(),
            "faction": self.faction,
            "attitude": self.attitude,
            "quest_giver": self.quest_giver,
            "merchant": self.merchant,
            "dialogue_options": self.dialogue_options,
            "inventory": [item.to_dict() for item in self.inventory]
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'NPC':
        ability_scores_data = data.get("ability_scores", {})
        ability_scores = AbilityScores(**ability_scores_data)
        
        inventory = [Item.from_dict(item_data) for item_data in data.get("inventory", [])]
        
        return cls(
            id=data.get("id", str(uuid.uuid4())),
            name=data.get("name", ""),
            description=data.get("description", ""),
            personality=data.get("personality", ""),
            location=data.get("location", ""),
            level=data.get("level", 1),
            max_hp=data.get("max_hp", 10),
            current_hp=data.get("current_hp", 10),
            armor_class=data.get("armor_class", 10),
            ability_scores=ability_scores,
            faction=data.get("faction", ""),
            attitude=data.get("attitude", "neutral"),
            quest_giver=data.get("quest_giver", False),
            merchant=data.get("merchant", False),
            dialogue_options=data.get("dialogue_options", []),
            inventory=inventory
        )


@dataclass
class Location:
    """Represents a location in the game world."""
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    name: str = ""
    description: str = ""
    location_type: str = "generic"  # town, dungeon, wilderness, etc.
    
    # Connections to other locations
    connections: Dict[str, str] = field(default_factory=dict)  # direction -> location_id
    
    # NPCs and items present
    npcs: List[str] = field(default_factory=list)  # NPC IDs
    items: List[Item] = field(default_factory=list)
    
    # Environmental details
    features: List[str] = field(default_factory=list)
    hazards: List[str] = field(default_factory=list)
    
    # Quest and story flags
    discovered: bool = False
    visited: bool = False
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "location_type": self.location_type,
            "connections": self.connections,
            "npcs": self.npcs,
            "items": [item.to_dict() for item in self.items],
            "features": self.features,
            "hazards": self.hazards,
            "discovered": self.discovered,
            "visited": self.visited
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Location':
        items = [Item.from_dict(item_data) for item_data in data.get("items", [])]
        
        return cls(
            id=data.get("id", str(uuid.uuid4())),
            name=data.get("name", ""),
            description=data.get("description", ""),
            location_type=data.get("location_type", "generic"),
            connections=data.get("connections", {}),
            npcs=data.get("npcs", []),
            items=items,
            features=data.get("features", []),
            hazards=data.get("hazards", []),
            discovered=data.get("discovered", False),
            visited=data.get("visited", False)
        )


@dataclass
class Quest:
    """Represents a quest or mission."""
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    title: str = ""
    description: str = ""
    objectives: List[str] = field(default_factory=list)
    completed_objectives: List[bool] = field(default_factory=list)
    
    # Quest metadata
    giver_npc_id: str = ""
    location_id: str = ""
    level_requirement: int = 1
    reward_xp: int = 0
    reward_gp: int = 0
    reward_items: List[Item] = field(default_factory=list)
    
    # Quest status
    status: str = "available"  # available, active, completed, failed
    notes: str = ""
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "objectives": self.objectives,
            "completed_objectives": self.completed_objectives,
            "giver_npc_id": self.giver_npc_id,
            "location_id": self.location_id,
            "level_requirement": self.level_requirement,
            "reward_xp": self.reward_xp,
            "reward_gp": self.reward_gp,
            "reward_items": [item.to_dict() for item in self.reward_items],
            "status": self.status,
            "notes": self.notes
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Quest':
        reward_items = [Item.from_dict(item_data) for item_data in data.get("reward_items", [])]
        
        return cls(
            id=data.get("id", str(uuid.uuid4())),
            title=data.get("title", ""),
            description=data.get("description", ""),
            objectives=data.get("objectives", []),
            completed_objectives=data.get("completed_objectives", []),
            giver_npc_id=data.get("giver_npc_id", ""),
            location_id=data.get("location_id", ""),
            level_requirement=data.get("level_requirement", 1),
            reward_xp=data.get("reward_xp", 0),
            reward_gp=data.get("reward_gp", 0),
            reward_items=reward_items,
            status=data.get("status", "available"),
            notes=data.get("notes", "")
        )