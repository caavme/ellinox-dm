
"""
User interface handling for CLI and web interfaces
"""

import sys
import re
from typing import Dict, Any, List, Optional
from datetime import datetime

try:
    from flask import Flask, render_template, request, jsonify, session
    from flask_socketio import SocketIO, emit
    FLASK_AVAILABLE = True
except ImportError:
    FLASK_AVAILABLE = False

from .game_state import GameState
from .ai_engine import AIEngine
from .config import Config
from .rules import DiceEngine, RulesEngine, SkillType, AbilityScore
from .models import Character, CharacterClass, Race, AbilityScores


class GameInterface:
    """Main interface controller for the DM application."""
    
    def __init__(self, game_state: GameState, ai_engine: AIEngine, config: Config):
        self.game_state = game_state
        self.ai_engine = ai_engine
        self.config = config
        
        # CLI interface state
        self.cli_running = False
        self.current_input = ""
        
        # Web interface
        self.flask_app = None
        self.socketio = None
        if FLASK_AVAILABLE:
            self._setup_flask_app()
    
    def start_cli_interface(self) -> None:
        """Start the command-line interface."""
        self.cli_running = True
        print("\n🎲 Ellinox DM CLI Interface")
        print("Type 'help' for commands, 'quit' to exit")
        print("=" * 50)
        
        # Show current status
        self._show_status()
        
        while self.cli_running:
            try:
                user_input = input("\n> ").strip()
                if user_input.lower() in ['quit', 'exit', 'q']:
                    self._handle_quit()
                    break
                
                if user_input:
                    self._process_cli_command(user_input)
                    
            except KeyboardInterrupt:
                print("\nUse 'quit' to exit properly.")
            except EOFError:
                break
        
        print("\n👋 Goodbye!")
    
    def _process_cli_command(self, command: str) -> None:
        """Process a CLI command."""
        # Parse command and arguments
        parts = command.split(None, 1)
        cmd = parts[0].lower() if parts else ""
        args = parts[1] if len(parts) > 1 else ""
        
        # Handle commands
        if cmd == "help":
            self._show_help()
        elif cmd == "status":
            self._show_status()
        elif cmd == "look" or cmd == "l":
            self._handle_look()
        elif cmd == "characters" or cmd == "chars":
            self._show_characters()
        elif cmd == "create":
            if args.lower().startswith("character"):
                self._create_character_wizard()
            else:
                print("Usage: create character")
        elif cmd == "roll":
            self._handle_roll(args)
        elif cmd == "move" or cmd == "go":
            self._handle_movement(args)
        elif cmd == "talk" or cmd == "speak":
            self._handle_dialogue(args)
        elif cmd == "combat":
            self._handle_combat_command(args)
        elif cmd == "save":
            self.game_state.save_campaign()
            print("💾 Campaign saved!")
        elif cmd == "export":
            filename = self.game_state.export_session_log()
            if filename:
                print(f"📝 Session log exported to: {filename}")
        elif cmd in ["action", "act", "do"]:
            self._handle_player_action(args)
        else:
            # Treat unknown commands as player actions
            self._handle_player_action(command)
    
    def _show_help(self) -> None:
        """Show CLI help information."""
        help_text = """
🎲 Ellinox DM Commands:

Basic Commands:
  help                 - Show this help
  status              - Show current game status
  look, l             - Look around current location
  quit, exit, q       - Exit the game

Character Management:
  characters, chars   - Show active characters
  create character    - Create a new character

Game Actions:
  action <text>       - Perform an action (AI will respond)
  talk <npc>         - Talk to an NPC
  move <direction>    - Move in a direction
  roll <dice>        - Roll dice (e.g., "roll 1d20+5")

Combat:
  combat start       - Start combat encounter
  combat next        - Next turn in combat
  combat end         - End combat

Utility:
  save              - Save campaign
  export            - Export session log

Examples:
  action I search the room for hidden doors
  talk innkeeper
  roll 1d20+3
  move north
"""
        print(help_text)
    
    def _show_status(self) -> None:
        """Show current game status."""
        print(f"\n📍 Campaign: {self.game_state.campaign_name}")
        
        location = self.game_state.get_current_location()
        if location:
            print(f"🗺️  Location: {location.name}")
        
        characters = self.game_state.get_active_characters()
        if characters:
            print(f"👥 Party: {', '.join(c.name for c in characters)}")
        
        if self.game_state.in_combat:
            current_actor = self.game_state.combat_engine.get_current_actor()
            print(f"⚔️  Combat: Round {self.game_state.combat_engine.round_number} - {current_actor}'s turn")
        
        active_quests = [q for q in self.game_state.quests.values() if q.status == "active"]
        if active_quests:
            print(f"📜 Active Quests: {len(active_quests)}")
    
    def _handle_look(self) -> None:
        """Handle look command."""
        location = self.game_state.get_current_location()
        if not location:
            print("You are nowhere...")
            return
        
        print(f"\n🏛️  {location.name}")
        print(f"   {location.description}")
        
        if location.features:
            print(f"   Features: {', '.join(location.features)}")
        
        npcs = self.game_state.get_npcs_at_location()
        if npcs:
            print(f"   NPCs: {', '.join(npc.name for npc in npcs)}")
        
        if location.connections:
            exits = []
            for direction, loc_id in location.connections.items():
                if loc_id in self.game_state.locations:
                    dest = self.game_state.locations[loc_id]
                    exits.append(f"{direction} to {dest.name}")
            if exits:
                print(f"   Exits: {', '.join(exits)}")
    
    def _show_characters(self) -> None:
        """Show active characters."""
        characters = self.game_state.get_active_characters()
        if not characters:
            print("No active characters. Use 'create character' to make one.")
            return
        
        for char in characters:
            print(f"\n👤 {char.name}")
            print(f"   Level {char.level} {char.race.value.title()} {char.character_class.value.title()}")
            print(f"   HP: {char.current_hp}/{char.max_hp}")
            print(f"   AC: {char.armor_class}")
            if char.conditions:
                print(f"   Conditions: {', '.join(char.conditions)}")
    
    def _create_character_wizard(self) -> None:
        """Interactive character creation wizard."""
        print("\n✨ Character Creation Wizard")
        print("=" * 30)
        
        try:
            # Name
            name = input("Character Name: ").strip()
            if not name:
                print("Character creation cancelled.")
                return
            
            # Race
            print("\nAvailable Races:")
            for i, race in enumerate(Race, 1):
                print(f"  {i}. {race.value.replace('_', ' ').title()}")
            
            race_choice = input("Choose race (1-{}): ".format(len(Race))).strip()
            try:
                race = list(Race)[int(race_choice) - 1]
            except (ValueError, IndexError):
                race = Race.HUMAN
                print(f"Invalid choice, defaulting to {race.value}")
            
            # Class
            print("\nAvailable Classes:")
            for i, char_class in enumerate(CharacterClass, 1):
                print(f"  {i}. {char_class.value.title()}")
            
            class_choice = input("Choose class (1-{}): ".format(len(CharacterClass))).strip()
            try:
                character_class = list(CharacterClass)[int(class_choice) - 1]
            except (ValueError, IndexError):
                character_class = CharacterClass.FIGHTER
                print(f"Invalid choice, defaulting to {character_class.value}")
            
            # Background
            background = input("Background (optional): ").strip()
            
            # Create character with default stats
            character = Character(
                name=name,
                race=race,
                character_class=character_class,
                background=background or "Adventurer",
                ability_scores=AbilityScores(
                    strength=13, dexterity=14, constitution=12,
                    intelligence=10, wisdom=12, charisma=11
                ),
                max_hp=10 + RulesEngine.calculate_modifier(12),  # Con modifier
                armor_class=12,  # Basic armor
                skill_proficiencies=["perception", "athletics"] if character_class == CharacterClass.FIGHTER else ["stealth", "acrobatics"]
            )
            character.current_hp = character.max_hp
            
            # Add to game
            self.game_state.add_character(character)
            print(f"\n✅ Created character: {character.name}!")
            print(f"   Added to active party.")
            
        except KeyboardInterrupt:
            print("\nCharacter creation cancelled.")
    
    def _handle_roll(self, dice_notation: str) -> None:
        """Handle dice rolling."""
        if not dice_notation:
            dice_notation = "1d20"
        
        try:
            result = DiceEngine.parse_dice_notation(dice_notation)
            
            # Format output
            roll_str = f"🎲 Rolling {dice_notation}: "
            
            if result.dice_count > 0:
                rolls_str = ", ".join(map(str, result.rolls))
                roll_str += f"[{rolls_str}]"
                
                if result.modifier != 0:
                    modifier_str = f"+{result.modifier}" if result.modifier > 0 else str(result.modifier)
                    roll_str += f" {modifier_str}"
            
            roll_str += f" = {result.total}"
            
            if result.critical:
                roll_str += " 🎯 CRITICAL!"
            elif result.fumble:
                roll_str += " 💥 FUMBLE!"
            
            print(roll_str)
            
            # Log the roll
            self.game_state.log_event("dice_roll", f"Rolled {dice_notation}: {result.total}")
            
        except Exception as e:
            print(f"❌ Invalid dice notation: {e}")
            print("Example: roll 1d20+5, roll 2d6, roll 1d8+2")
    
    def _handle_movement(self, direction: str) -> None:
        """Handle movement between locations."""
        if not direction:
            print("Move where? (e.g., 'move north')")
            return
        
        location = self.game_state.get_current_location()
        if not location:
            print("You are nowhere to move from!")
            return
        
        direction = direction.lower().strip()
        
        if direction not in location.connections:
            available = list(location.connections.keys())
            print(f"Can't go {direction}. Available directions: {', '.join(available)}")
            return
        
        destination_id = location.connections[direction]
        destination = self.game_state.locations.get(destination_id)
        
        if not destination:
            print(f"The path {direction} leads nowhere...")
            return
        
        # Move to new location
        self.game_state.move_to_location(destination_id)
        print(f"🚶 You travel {direction} to {destination.name}")
        
        # Auto-look at new location
        self._handle_look()
    
    def _handle_dialogue(self, npc_name: str) -> None:
        """Handle talking to NPCs."""
        if not npc_name:
            npcs = self.game_state.get_npcs_at_location()
            if not npcs:
                print("There's no one here to talk to.")
                return
            elif len(npcs) == 1:
                npc = npcs[0]
            else:
                print(f"Who do you want to talk to? {', '.join(n.name for n in npcs)}")
                return
        else:
            # Find NPC by name
            npcs = self.game_state.get_npcs_at_location()
            npc = None
            for n in npcs:
                if npc_name.lower() in n.name.lower():
                    npc = n
                    break
            
            if not npc:
                print(f"There's no '{npc_name}' here.")
                return
        
        print(f"\n💬 Talking to {npc.name}")
        
        # Show NPC description if first time meeting
        if not npc.dialogue_options:
            print(f"   {npc.description}")
        
        # Get player dialogue
        player_says = input("What do you say? ").strip()
        if not player_says:
            print("You decide to remain silent.")
            return
        
        # Generate AI response
        context = self.game_state.get_context_summary()
        ai_response = self.ai_engine.generate_npc_dialogue(
            npc.name, npc.description + f" Personality: {npc.personality}",
            context, player_says
        )
        
        print(f"\n{npc.name}: \"{ai_response}\"")
        
        # Log the interaction
        self.game_state.log_event("dialogue", f"Talked to {npc.name}: {player_says}")
    
    def _handle_player_action(self, action: str) -> None:
        """Handle general player actions with AI response."""
        if not action:
            print("What do you want to do?")
            return
        
        print(f"\n🎭 {action}")
        
        # Get current context
        context = self.game_state.get_context_summary()
        
        # Generate AI response
        ai_response = self.ai_engine.generate_dm_response(context, action)
        
        print(f"\n🎲 DM: {ai_response}")
        
        # Log the action
        self.game_state.log_event("player_action", action)
        self.game_state.log_event("dm_response", ai_response)
    
    def _handle_combat_command(self, args: str) -> None:
        """Handle combat-related commands."""
        if not args:
            if self.game_state.in_combat:
                current = self.game_state.combat_engine.get_current_actor()
                print(f"⚔️  Combat active - Round {self.game_state.combat_engine.round_number}")
                print(f"   Current turn: {current}")
            else:
                print("Not in combat. Use 'combat start' to begin an encounter.")
            return
        
        cmd = args.lower().strip()
        
        if cmd == "start":
            if self.game_state.in_combat:
                print("Already in combat!")
                return
            
            # Generate encounter
            characters = self.game_state.get_active_characters()
            if not characters:
                print("No characters to fight with!")
                return
            
            avg_level = sum(c.level for c in characters) // len(characters)
            location = self.game_state.get_current_location()
            location_type = location.location_type if location else "dungeon"
            
            encounter_desc = self.ai_engine.generate_encounter(avg_level, location_type)
            print(f"\n⚔️  {encounter_desc}")
            
            # Simple combat participants (could be expanded)
            participants = {}
            for char in characters:
                participants[char.name] = {
                    "dexterity": char.ability_scores.dexterity,
                    "initiative_bonus": char.initiative_bonus
                }
            
            # Add generic enemy
            participants["Goblin"] = {"dexterity": 14, "initiative_bonus": 0}
            
            initiative_order = self.game_state.start_combat(participants)
            print(f"Initiative order: {initiative_order}")
            
        elif cmd == "next":
            if not self.game_state.in_combat:
                print("Not in combat!")
                return
            
            turn_info = self.game_state.combat_engine.next_turn()
            print(f"⚔️  {turn_info}")
            
        elif cmd == "end":
            if not self.game_state.in_combat:
                print("Not in combat!")
                return
            
            self.game_state.end_combat()
            print("⚔️  Combat ended!")
        
        else:
            print("Combat commands: start, next, end")
    
    def _handle_quit(self) -> None:
        """Handle application quit."""
        self.game_state.save_campaign()
        
        # Export session log
        filename = self.game_state.export_session_log()
        if filename:
            print(f"📝 Session log saved to: {filename}")
        
        self.cli_running = False
    
    def _setup_flask_app(self) -> None:
        """Setup Flask web application."""
        if not FLASK_AVAILABLE:
            return
        
        self.flask_app = Flask(__name__, 
                              template_folder='../templates',
                              static_folder='../static')
        self.flask_app.secret_key = 'ellinox-dm-secret-key'
        self.socketio = SocketIO(self.flask_app, cors_allowed_origins="*")
        
        # Routes
        self.flask_app.add_url_rule('/', 'index', self._web_index)
        self.flask_app.add_url_rule('/api/action', 'api_action', self._api_action, methods=['POST'])
        self.flask_app.add_url_rule('/api/status', 'api_status', self._api_status)
        self.flask_app.add_url_rule('/api/roll', 'api_roll', self._api_roll, methods=['POST'])
        
        # Socket.IO events
        self.socketio.on_event('connect', self._socket_connect)
        self.socketio.on_event('disconnect', self._socket_disconnect)
        self.socketio.on_event('player_action', self._socket_player_action)
    
    def _web_index(self):
        """Web interface main page."""
        if not FLASK_AVAILABLE:
            return "Flask not available"
        
        return render_template('index.html', 
                              campaign_name=self.game_state.campaign_name)
    
    def _api_action(self):
        """API endpoint for player actions."""
        data = request.get_json()
        action = data.get('action', '').strip()
        
        if not action:
            return jsonify({'error': 'No action provided'})
        
        # Process action
        context = self.game_state.get_context_summary()
        ai_response = self.ai_engine.generate_dm_response(context, action)
        
        # Log events
        self.game_state.log_event("player_action", action)
        self.game_state.log_event("dm_response", ai_response)
        
        return jsonify({
            'action': action,
            'response': ai_response,
            'context': context
        })
    
    def _api_status(self):
        """API endpoint for game status."""
        location = self.game_state.get_current_location()
        characters = self.game_state.get_active_characters()
        
        return jsonify({
            'campaign': self.game_state.campaign_name,
            'location': {
                'name': location.name if location else 'Unknown',
                'description': location.description if location else ''
            },
            'characters': [
                {
                    'name': char.name,
                    'level': char.level,
                    'hp': f"{char.current_hp}/{char.max_hp}",
                    'class': char.character_class.value.title()
                }
                for char in characters
            ],
            'in_combat': self.game_state.in_combat
        })
    
    def _api_roll(self):
        """API endpoint for dice rolling."""
        data = request.get_json()
        dice_notation = data.get('dice', '1d20')
        
        try:
            result = DiceEngine.parse_dice_notation(dice_notation)
            return jsonify({
                'dice': dice_notation,
                'rolls': result.rolls,
                'modifier': result.modifier,
                'total': result.total,
                'critical': result.critical,
                'fumble': result.fumble
            })
        except Exception as e:
            return jsonify({'error': str(e)})
    
    def _socket_connect(self):
        """Handle WebSocket connection."""
        print(f"Client connected: {request.sid}")
    
    def _socket_disconnect(self):
        """Handle WebSocket disconnection."""
        print(f"Client disconnected: {request.sid}")
    
    def _socket_player_action(self, data):
        """Handle player action via WebSocket."""
        action = data.get('action', '').strip()
        if not action:
            return
        
        context = self.game_state.get_context_summary()
        ai_response = self.ai_engine.generate_dm_response(context, action)
        
        # Emit response to all connected clients
        self.socketio.emit('dm_response', {
            'action': action,
            'response': ai_response,
            'timestamp': datetime.now().isoformat()
        })
        
        # Log events
        self.game_state.log_event("player_action", action)
        self.game_state.log_event("dm_response", ai_response)
    
    def start_web_interface(self, host: str = '127.0.0.1', port: int = 5000) -> None:
        """Start the web interface."""
        if not FLASK_AVAILABLE:
            print("❌ Flask not available. Install with: pip install flask flask-socketio")
            return
        
        debug = self.config.get("interface.web_debug", False)
        self.socketio.run(self.flask_app, host=host, port=port, debug=debug)