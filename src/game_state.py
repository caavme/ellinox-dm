"""
Game state management and campaign data
"""

from typing import Dict, List, Optional, Any
from datetime import datetime
import json

from .models import Character, NPC, Location, Quest, Item
from .storage import StorageManager
from .rules import CombatEngine, RulesEngine


class GameState:
    """Manages the current state of the game/campaign."""
    
    def __init__(self, campaign_name: str, storage: StorageManager):
        self.campaign_name = campaign_name
        self.storage = storage
        
        # Game entities
        self.characters: Dict[str, Character] = {}
        self.npcs: Dict[str, NPC] = {}
        self.locations: Dict[str, Location] = {}
        self.quests: Dict[str, Quest] = {}
        
        # Current game state
        self.current_location_id: str = ""
        self.active_characters: List[str] = []  # Character IDs in the party
        
        # Combat state
        self.combat_engine = CombatEngine()
        self.in_combat: bool = False
        
        # Session tracking
        self.session_log: List[Dict[str, Any]] = []
        self.session_start_time: datetime = datetime.now()
        
        # Load existing campaign data
        self.load_campaign()
    
    def load_campaign(self) -> None:
        """Load campaign data from storage."""
        try:
            campaign_data = self.storage.load_campaign(self.campaign_name)
            if campaign_data:
                self._deserialize_campaign_data(campaign_data)
                print(f"📂 Loaded campaign: {self.campaign_name}")
            else:
                print(f"📝 Creating new campaign: {self.campaign_name}")
                self._create_default_campaign()
        except Exception as e:
            print(f"⚠️  Error loading campaign: {e}")
            print("Creating new campaign...")
            self._create_default_campaign()
    
    def save_campaign(self) -> None:
        """Save campaign data to storage."""
        try:
            campaign_data = self._serialize_campaign_data()
            self.storage.save_campaign(self.campaign_name, campaign_data)
            print(f"💾 Campaign saved: {self.campaign_name}")
        except Exception as e:
            print(f"⚠️  Error saving campaign: {e}")
    
    def _serialize_campaign_data(self) -> Dict[str, Any]:
        """Convert game state to serializable format."""
        return {
            "campaign_name": self.campaign_name,
            "characters": {cid: char.to_dict() for cid, char in self.characters.items()},
            "npcs": {nid: npc.to_dict() for nid, npc in self.npcs.items()},
            "locations": {lid: loc.to_dict() for lid, loc in self.locations.items()},
            "quests": {qid: quest.to_dict() for qid, quest in self.quests.items()},
            "current_location_id": self.current_location_id,
            "active_characters": self.active_characters,
            "in_combat": self.in_combat,
            "session_log": self.session_log,
            "last_saved": datetime.now().isoformat()
        }
    
    def _deserialize_campaign_data(self, data: Dict[str, Any]) -> None:
        """Load game state from serialized data."""
        # Load characters
        characters_data = data.get("characters", {})
        self.characters = {cid: Character.from_dict(cdata) 
                          for cid, cdata in characters_data.items()}
        
        # Load NPCs
        npcs_data = data.get("npcs", {})
        self.npcs = {nid: NPC.from_dict(ndata) 
                    for nid, ndata in npcs_data.items()}
        
        # Load locations
        locations_data = data.get("locations", {})
        self.locations = {lid: Location.from_dict(ldata) 
                         for lid, ldata in locations_data.items()}
        
        # Load quests
        quests_data = data.get("quests", {})
        self.quests = {qid: Quest.from_dict(qdata) 
                      for qid, qdata in quests_data.items()}
        
        # Load game state
        self.current_location_id = data.get("current_location_id", "")
        self.active_characters = data.get("active_characters", [])
        self.in_combat = data.get("in_combat", False)
        self.session_log = data.get("session_log", [])
    
    def _create_default_campaign(self) -> None:
        """Create a default campaign with sample data."""
        # Create a default starting location
        starting_town = Location(
            name="Greenbrook Village",
            description="A peaceful farming village nestled in a valley. Thatched-roof cottages line cobblestone streets, and the sound of the babbling brook that gives the town its name can be heard throughout.",
            location_type="town",
            features=["Tavern: The Prancing Pony", "General Store", "Blacksmith", "Town Square"],
            discovered=True,
            visited=True
        )
        self.locations[starting_town.id] = starting_town
        self.current_location_id = starting_town.id
        
        # Create a sample NPC (tavern keeper)
        tavern_keeper = NPC(
            name="Marta Brownbottle",
            description="A middle-aged halfling woman with curly brown hair and a warm smile. She runs The Prancing Pony tavern.",
            personality="Friendly, talkative, loves to share local gossip and stories.",
            location=starting_town.id,
            attitude="friendly",
            quest_giver=True,
            dialogue_options=[
                "Welcome to The Prancing Pony! What can I get you?",
                "Strange things have been happening in the old forest lately...",
                "The merchant caravan is three days overdue. I'm starting to worry."
            ]
        )
        self.npcs[tavern_keeper.id] = tavern_keeper
        starting_town.npcs.append(tavern_keeper.id)
        
        # Create a sample quest
        missing_caravan_quest = Quest(
            title="Missing Caravan",
            description="The merchant caravan from Millhaven is three days overdue. Investigate what happened to them.",
            objectives=[
                "Find the missing merchant caravan",
                "Discover what happened to the merchants",
                "Report back to Marta at The Prancing Pony"
            ],
            completed_objectives=[False, False, False],
            giver_npc_id=tavern_keeper.id,
            location_id=starting_town.id,
            level_requirement=1,
            reward_xp=200,
            reward_gp=50,
            status="available"
        )
        self.quests[missing_caravan_quest.id] = missing_caravan_quest
        
        # Create a dungeon location
        dark_forest = Location(
            name="Darkwood Forest",
            description="An ancient forest where the trees grow so thick that little sunlight reaches the forest floor. Strange sounds echo from its depths.",
            location_type="wilderness",
            connections={"south": starting_town.id},
            features=["Dense canopy", "Winding paths", "Ancient ruins"],
            hazards=["Wild animals", "Easy to get lost", "Bandits"],
            discovered=False
        )
        self.locations[dark_forest.id] = dark_forest
        starting_town.connections["north"] = dark_forest.id
        
        print("🎭 Default campaign created with sample content")
    
    def add_character(self, character: Character) -> None:
        """Add a character to the campaign."""
        self.characters[character.id] = character
        if character.id not in self.active_characters:
            self.active_characters.append(character.id)
        self.save_campaign()
    
    def get_active_characters(self) -> List[Character]:
        """Get list of active party members."""
        return [self.characters[cid] for cid in self.active_characters 
                if cid in self.characters]
    
    def get_character_by_name(self, name: str) -> Optional[Character]:
        """Get character by name."""
        for char in self.characters.values():
            if char.name.lower() == name.lower():
                return char
        return None
    
    def get_current_location(self) -> Optional[Location]:
        """Get the current location."""
        return self.locations.get(self.current_location_id)
    
    def move_to_location(self, location_id: str) -> bool:
        """Move party to a new location."""
        if location_id in self.locations:
            self.current_location_id = location_id
            location = self.locations[location_id]
            location.visited = True
            self.log_event("movement", f"Party moved to {location.name}")
            self.save_campaign()
            return True
        return False
    
    def get_npcs_at_location(self, location_id: str = None) -> List[NPC]:
        """Get NPCs at a specific location (or current location)."""
        if location_id is None:
            location_id = self.current_location_id
        
        location = self.locations.get(location_id)
        if not location:
            return []
        
        return [self.npcs[npc_id] for npc_id in location.npcs 
                if npc_id in self.npcs]
    
    def get_available_quests(self) -> List[Quest]:
        """Get available quests for the current location."""
        available = []
        for quest in self.quests.values():
            if (quest.status == "available" and 
                quest.location_id == self.current_location_id):
                available.append(quest)
        return available
    
    def start_combat(self, participants: Dict[str, Dict[str, Any]]) -> List[tuple]:
        """Start combat encounter."""
        self.in_combat = True
        initiative_order = self.combat_engine.roll_initiative(participants)
        self.log_event("combat", f"Combat started! Initiative: {initiative_order}")
        return initiative_order
    
    def end_combat(self) -> None:
        """End combat encounter."""
        self.in_combat = False
        self.combat_engine = CombatEngine()  # Reset combat state
        self.log_event("combat", "Combat ended")
    
    def log_event(self, event_type: str, description: str, data: Dict[str, Any] = None) -> None:
        """Log a game event."""
        event = {
            "timestamp": datetime.now().isoformat(),
            "type": event_type,
            "description": description,
            "data": data or {}
        }
        self.session_log.append(event)
    
    def _format_ability_score_description(self, score: int, ability_name: str) -> str:
        """Format an ability score with descriptive text."""
        modifier = RulesEngine.calculate_modifier(score)
        modifier_text = f"+{modifier}" if modifier >= 0 else str(modifier)
        
        # Descriptive text based on score
        if score >= 18:
            description = "Exceptional"
        elif score >= 16:
            description = "Very High"
        elif score >= 14:
            description = "Above Average"
        elif score >= 12:
            description = "Good"
        elif score >= 10:
            description = "Average"
        elif score >= 8:
            description = "Below Average"
        else:
            description = "Poor"
        
        return f"{ability_name}: {score} ({modifier_text}, {description})"
    
    def get_context_summary(self, acting_character_name: str = None) -> str:
        """Get a summary of current game context for AI, optionally focused on a specific character."""
        context_parts = []
        
        # Current location
        location = self.get_current_location()
        if location:
            context_parts.append(f"Location: {location.name}")
            context_parts.append(f"Description: {location.description}")
            if location.features:
                context_parts.append(f"Notable features: {', '.join(location.features)}")
        
        # Active characters with detailed ability scores
        characters = self.get_active_characters()
        if characters:
            context_parts.append("\n=== PARTY MEMBERS ===")
            for char in characters:
                # Basic info
                char_info = f"{char.name} - Level {char.level} {char.race.value.title()} {char.character_class.value.title()}"
                if char.background:
                    char_info += f" ({char.background})"
                context_parts.append(char_info)
                
                # Ability scores with modifiers and descriptions
                abilities = []
                abilities.append(self._format_ability_score_description(char.ability_scores.strength, "STR"))
                abilities.append(self._format_ability_score_description(char.ability_scores.dexterity, "DEX"))
                abilities.append(self._format_ability_score_description(char.ability_scores.constitution, "CON"))
                abilities.append(self._format_ability_score_description(char.ability_scores.intelligence, "INT"))
                abilities.append(self._format_ability_score_description(char.ability_scores.wisdom, "WIS"))
                abilities.append(self._format_ability_score_description(char.ability_scores.charisma, "CHA"))
                context_parts.append(f"  Abilities: {' | '.join(abilities)}")
                
                # Combat stats
                context_parts.append(f"  HP: {char.current_hp}/{char.max_hp}, AC: {char.armor_class}, Speed: {char.speed}")
                
                # Conditions
                if char.conditions:
                    context_parts.append(f"  Conditions: {', '.join(char.conditions)}")
                
                # Highlight the acting character
                if acting_character_name and char.name.lower() == acting_character_name.lower():
                    context_parts.append(f"  >>> {char.name} is attempting an action <<<")
                
                context_parts.append("")  # Empty line between characters
        
        # NPCs present
        npcs = self.get_npcs_at_location()
        if npcs:
            context_parts.append("=== NPCs PRESENT ===")
            for npc in npcs:
                npc_info = f"{npc.name} - {npc.attitude.title()}"
                if npc.description:
                    npc_info += f" ({npc.description})"
                context_parts.append(npc_info)
                if npc.personality:
                    context_parts.append(f"  Personality: {npc.personality}")
        
        # Combat status
        if self.in_combat:
            current_actor = self.combat_engine.get_current_actor()
            context_parts.append(f"\n=== COMBAT STATUS ===")
            context_parts.append(f"Round {self.combat_engine.round_number}, {current_actor}'s turn")
            context_parts.append("Initiative order: " + ", ".join([f"{name} ({init})" for name, init in self.combat_engine.initiative_order]))
        
        # Active quests
        active_quests = [q for q in self.quests.values() if q.status == "active"]
        if active_quests:
            context_parts.append("\n=== ACTIVE QUESTS ===")
            for quest in active_quests:
                context_parts.append(f"{quest.title}: {quest.description}")
                for i, objective in enumerate(quest.objectives):
                    status = "✓" if i < len(quest.completed_objectives) and quest.completed_objectives[i] else "○"
                    context_parts.append(f"  {status} {objective}")
        
        # Available quests
        available_quests = self.get_available_quests()
        if available_quests:
            context_parts.append("\n=== AVAILABLE QUESTS ===")
            for quest in available_quests:
                context_parts.append(f"{quest.title}: {quest.description}")
        
        return "\n".join(context_parts)
    
    def export_session_log(self, filename: str = None) -> str:
        """Export session log to text file."""
        if filename is None:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"{self.campaign_name}_session_{timestamp}.txt"
        
        try:
            with open(filename, 'w') as f:
                f.write(f"Campaign: {self.campaign_name}\n")
                f.write(f"Session Date: {self.session_start_time.strftime('%Y-%m-%d %H:%M:%S')}\n")
                f.write("=" * 50 + "\n\n")
                
                for event in self.session_log:
                    timestamp = datetime.fromisoformat(event['timestamp']).strftime('%H:%M:%S')
                    f.write(f"[{timestamp}] {event['description']}\n")
                
            return filename
        except Exception as e:
            print(f"Error exporting session log: {e}")
            return ""