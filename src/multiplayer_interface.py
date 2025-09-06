"""
Enhanced multiplayer interface for React frontend
"""

import json
import uuid
from typing import Dict, Any, List, Optional, Set
from datetime import datetime
from dataclasses import dataclass, asdict

try:
    from flask import Flask, request, jsonify
    from flask_socketio import SocketIO, emit, join_room, leave_room, rooms
    from flask_cors import CORS
    FLASK_AVAILABLE = True
except ImportError:
    FLASK_AVAILABLE = False

from .game_state import GameState
from .ai_engine import AIEngine
from .config import Config
from .rules import DiceEngine, RulesEngine
from .models import Character, CharacterClass, Race, AbilityScores


@dataclass
class Player:
    """Represents a connected player."""
    id: str
    name: str
    socket_id: str
    character_id: Optional[str] = None
    is_dm: bool = False
    connected_at: datetime = None
    last_activity: datetime = None

    def __post_init__(self):
        if self.connected_at is None:
            self.connected_at = datetime.now()
        if self.last_activity is None:
            self.last_activity = datetime.now()


class MultiplayerInterface:
    """Enhanced interface for React multiplayer frontend."""
    
    def __init__(self, game_state: GameState, ai_engine: AIEngine, config: Config):
        self.game_state = game_state
        self.ai_engine = ai_engine
        self.config = config
        
        # Multiplayer state
        self.players: Dict[str, Player] = {}  # player_id -> Player
        self.socket_to_player: Dict[str, str] = {}  # socket_id -> player_id
        self.campaign_rooms: Dict[str, Set[str]] = {}  # campaign -> set of player_ids
        
        # Flask app setup
        self.flask_app = None
        self.socketio = None
        if FLASK_AVAILABLE:
            self._setup_flask_app()
    
    def _setup_flask_app(self) -> None:
        """Setup Flask application with enhanced multiplayer support."""
        if not FLASK_AVAILABLE:
            print("❌ Flask not available!")
            return
        
        print("🔧 Setting up Flask app...")
        
        # NUCLEAR OPTION: Completely disable host validation at the Werkzeug level
        try:
            import werkzeug.serving
            original_check = werkzeug.serving.WSGIRequestHandler.address_string
            def patched_address_string(self):
                return self.client_address[0]
            werkzeug.serving.WSGIRequestHandler.address_string = patched_address_string
            print("🔧 Applied Werkzeug host validation bypass")
        except Exception as e:
            print(f"🔧 Could not patch Werkzeug: {e}")
        
        self.flask_app = Flask(__name__)
        self.flask_app.config['SECRET_KEY'] = 'ellinox-dm-multiplayer-key'
        
        # Add this to handle reverse proxy - completely disable host checking
        self.flask_app.config['SERVER_NAME'] = None
        self.flask_app.config['APPLICATION_ROOT'] = '/'
        
        # Add a before_request handler to bypass host validation
        @self.flask_app.before_request
        def handle_proxy_headers():
            return None
        
        # Enable CORS for all origins (development mode)
        CORS(self.flask_app, 
             origins="*",
             allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
             methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
             supports_credentials=True)
        print("🔧 CORS configured for all origins")
        
        # Initialize SocketIO with very permissive settings
        self.socketio = SocketIO(
            self.flask_app,
            cors_allowed_origins="*",
            cors_credentials=True,
            logger=False,
            engineio_logger=False,
            transports=['polling'],
            ping_timeout=60,
            ping_interval=25,
            allow_upgrades=False,
            always_connect=True,
            cookie=False  # Disable cookies for reverse proxy
        )
        print("🔧 SocketIO initialized with universal access")
        
        # REST API Routes
        print("🔧 Setting up API routes...")
        self._setup_api_routes()
        
        # WebSocket Events
        print("🔧 Setting up socket events...")
        self._setup_socket_events()
        
        print("🔧 Flask app setup complete")
    
    def _setup_api_routes(self) -> None:
        """Setup REST API routes."""
        
        @self.flask_app.route('/api/health', methods=['GET'])
        def health_check():
            return jsonify({'status': 'healthy', 'timestamp': datetime.now().isoformat()})
        
        @self.flask_app.route('/api/campaigns', methods=['GET'])
        def get_campaigns():
            campaigns = self.game_state.storage.list_campaigns()
            return jsonify({'campaigns': campaigns})
        
        @self.flask_app.route('/api/campaigns', methods=['POST'])
        def create_campaign():
            data = request.get_json()
            campaign_name = data.get('campaign_name', '').strip()
            
            if not campaign_name:
                return jsonify({'error': 'Campaign name required'}), 400
            
            if len(campaign_name) < 3:
                return jsonify({'error': 'Campaign name must be at least 3 characters'}), 400
            
            if len(campaign_name) > 50:
                return jsonify({'error': 'Campaign name must be less than 50 characters'}), 400
            
            existing_campaigns = self.game_state.storage.list_campaigns()
            if campaign_name in existing_campaigns:
                return jsonify({'error': 'Campaign already exists'}), 400
            
            try:
                new_campaign = GameState(campaign_name, self.game_state.storage)
                new_campaign.save_campaign()
                
                return jsonify({
                    'campaign_name': campaign_name,
                    'message': 'Campaign created successfully'
                })
                
            except Exception as e:
                return jsonify({'error': f'Failed to create campaign: {str(e)}'}), 500
    
        @self.flask_app.route('/api/campaign/<campaign_name>/join', methods=['POST'])
        def join_campaign(campaign_name: str):
            data = request.get_json()
            player_name = data.get('player_name', '').strip()
            
            if not player_name:
                return jsonify({'error': 'Player name required'}), 400
            
            player_id = str(uuid.uuid4())
            player = Player(id=player_id, name=player_name, socket_id='')
            
            return jsonify({
                'player_id': player_id,
                'campaign_name': campaign_name,
                'player_name': player_name
            })
        
        @self.flask_app.route('/api/campaign/<campaign_name>/state', methods=['GET'])
        def get_campaign_state(campaign_name: str):
            if self.game_state.campaign_name != campaign_name:
                try:
                    self.game_state = GameState(campaign_name, self.game_state.storage)
                except Exception as e:
                    return jsonify({'error': f'Failed to load campaign: {str(e)}'}), 404
            
            return jsonify(self._get_full_game_state())
        
        @self.flask_app.route('/api/campaign/<campaign_name>/characters', methods=['GET'])
        def get_characters(campaign_name: str):
            characters = []
            for char in self.game_state.get_active_characters():
                characters.append({
                    'id': char.id,
                    'name': char.name,
                    'race': char.race.value,
                    'character_class': char.character_class.value,
                    'level': char.level,
                    'hp': {'current': char.current_hp, 'max': char.max_hp},
                    'ac': char.armor_class,
                    'conditions': char.conditions
                })
            return jsonify({'characters': characters})
        
        @self.flask_app.route('/api/campaign/<campaign_name>/characters', methods=['POST'])
        def create_character(campaign_name: str):
            data = request.get_json()
            
            try:
                character = Character(
                    name=data['name'],
                    race=Race(data['race']),
                    character_class=CharacterClass(data['character_class']),
                    background=data.get('background', 'Adventurer'),
                    ability_scores=AbilityScores(
                        strength=data.get('strength', 13),
                        dexterity=data.get('dexterity', 14),
                        constitution=data.get('constitution', 12),
                        intelligence=data.get('intelligence', 10),
                        wisdom=data.get('wisdom', 12),
                        charisma=data.get('charisma', 11)
                    )
                )
                
                character.max_hp = 10 + RulesEngine.calculate_modifier(character.ability_scores.constitution)
                character.current_hp = character.max_hp
                character.armor_class = 10 + RulesEngine.calculate_modifier(character.ability_scores.dexterity)
                
                self.game_state.add_character(character)
                
                self._broadcast_to_campaign(campaign_name, 'character_created', {
                    'character': self._character_to_dict(character)
                })
                
                return jsonify({'character': self._character_to_dict(character)})
                
            except Exception as e:
                return jsonify({'error': f'Failed to create character: {str(e)}'}), 400
        
        @self.flask_app.route('/api/roll', methods=['POST'])
        def roll_dice():
            data = request.get_json()
            dice_notation = data.get('dice', '1d20')
            player_id = data.get('player_id')
            
            try:
                result = DiceEngine.parse_dice_notation(dice_notation)
                
                roll_data = {
                    'player_id': player_id,
                    'dice': dice_notation,
                    'rolls': result.rolls,
                    'modifier': result.modifier,
                    'total': result.total,
                    'critical': result.critical,
                    'fumble': result.fumble,
                    'timestamp': datetime.now().isoformat()
                }
                
                campaign = self._get_player_campaign(player_id)
                if campaign:
                    self._broadcast_to_campaign(campaign, 'dice_roll', roll_data)
                
                return jsonify(roll_data)
                
            except Exception as e:
                return jsonify({'error': str(e)}), 400

        # Settings API endpoints
        @self.flask_app.route('/api/settings', methods=['GET'])
        def get_settings():
            """Get current application settings."""
            try:
                settings = {
                    'ai': {
                        'engine': self.config.get('ai.engine'),
                        'model_name': self.config.get('ai.model_name'),
                        'temperature': self.config.get('ai.temperature'),
                        'max_tokens': self.config.get('ai.max_tokens'),
                        'base_url': self.config.get('ai.base_url'),
                        'api_key': '***' if self.config.get('ai.api_key') else ''
                    },
                    'storage': {
                        'type': self.config.get('storage.type'),
                        'data_dir': self.config.get('storage.data_dir'),
                        'backup_enabled': self.config.get('storage.backup_enabled'),
                        'max_backups': self.config.get('storage.max_backups')
                    },
                    'game': {
                        'auto_save': self.config.get('game.auto_save'),
                        'save_interval': self.config.get('game.save_interval'),
                        'dice_animation': self.config.get('game.dice_animation'),
                        'verbose_combat': self.config.get('game.verbose_combat'),
                        'context_length': self.config.get('game.context_length', 2000)
                    },
                    'interface': {
                        'web_debug': self.config.get('interface.web_debug'),
                        'cli_colors': self.config.get('interface.cli_colors'),
                        'session_logging': self.config.get('interface.session_logging'),
                        'theme': self.config.get('interface.theme', 'dark')
                    }
                }
                
                return jsonify({
                    'settings': settings,
                    'ai_engine_info': self.ai_engine.get_engine_info()
                })
                
            except Exception as e:
                return jsonify({'error': f'Failed to get settings: {str(e)}'}), 500
        
        @self.flask_app.route('/api/settings', methods=['POST'])
        def update_settings():
            """Update application settings."""
            try:
                data = request.get_json()
                updated_settings = []
                
                # Update AI settings
                if 'ai' in data:
                    ai_settings = data['ai']
                    for key, value in ai_settings.items():
                        if key == 'api_key' and value == '***':
                            continue  # Skip masked API key
                        old_value = self.config.get(f'ai.{key}')
                        if old_value != value:
                            self.config.set(f'ai.{key}', value)
                            updated_settings.append(f'ai.{key}')
                
                # Update other sections
                for section in ['storage', 'game', 'interface']:
                    if section in data:
                        section_settings = data[section]
                        for key, value in section_settings.items():
                            old_value = self.config.get(f'{section}.{key}')
                            if old_value != value:
                                self.config.set(f'{section}.{key}', value)
                                updated_settings.append(f'{section}.{key}')
                
                # Reinitialize AI engine if AI settings changed
                ai_changed = any(setting.startswith('ai.') for setting in updated_settings)
                if ai_changed:
                    try:
                        self.ai_engine = AIEngine(self.config.config['ai'])
                        print("🔧 AI engine reinitialized with new settings")
                    except Exception as e:
                        return jsonify({'error': f'Failed to reinitialize AI engine: {str(e)}'}), 400
                
                return jsonify({
                    'message': 'Settings updated successfully',
                    'updated_settings': updated_settings,
                    'ai_engine_reinitialized': ai_changed
                })
                
            except Exception as e:
                return jsonify({'error': f'Failed to update settings: {str(e)}'}), 500
        
        @self.flask_app.route('/api/settings/test-ai', methods=['POST'])
        def test_ai_connection():
            """Test AI backend connection."""
            try:
                test_prompt = "Hello, this is a connection test."
                response = self.ai_engine.backend.generate(test_prompt)
                
                return jsonify({
                    'success': True,
                    'message': 'AI connection test successful',
                    'engine_info': self.ai_engine.get_engine_info(),
                    'test_response': response[:100] + '...' if len(response) > 100 else response
                })
                
            except Exception as e:
                return jsonify({
                    'success': False,
                    'error': f'AI connection test failed: {str(e)}'
                }), 400
        
        @self.flask_app.route('/api/settings/available-models', methods=['GET'])
        def get_available_models():
            """Get list of available AI models."""
            try:
                models = {
                    'ollama': [
                        'llama2', 'mistral', 'codellama', 'vicuna', 'wizard-vicuna-uncensored',
                        'llama2:13b', 'mistral:7b', 'orca-mini', 'neural-chat', 'starling-lm'
                    ],
                    'huggingface': [
                        'microsoft/DialoGPT-medium', 'microsoft/DialoGPT-large',
                        'facebook/blenderbot-400M-distill', 'facebook/blenderbot-1B-distill',
                        'microsoft/DialoGPT-small', 'gpt2', 'gpt2-medium', 'gpt2-large',
                        'EleutherAI/gpt-neo-2.7B', 'EleutherAI/gpt-j-6B'
                    ]
                }
                
                return jsonify({'models': models})
                
            except Exception as e:
                return jsonify({'error': f'Failed to get available models: {str(e)}'}), 500
        
        @self.flask_app.route('/api/settings/reset', methods=['POST'])
        def reset_settings():
            """Reset settings to defaults."""
            try:
                data = request.get_json()
                section = data.get('section', 'all')
                
                if section == 'all':
                    self.config.config = self.config.DEFAULT_CONFIG.copy()
                elif section in ['ai', 'storage', 'game', 'interface']:
                    self.config.config[section] = self.config.DEFAULT_CONFIG[section].copy()
                else:
                    return jsonify({'error': f'Invalid section: {section}'}), 400
                
                self.config.save()
                
                # Reinitialize AI engine if needed
                if section in ['all', 'ai']:
                    self.ai_engine = AIEngine(self.config.config['ai'])
                
                return jsonify({
                    'message': f'Settings reset to defaults for section: {section}',
                    'ai_engine_reinitialized': section in ['all', 'ai']
                })
                
            except Exception as e:
                return jsonify({'error': f'Failed to reset settings: {str(e)}'}), 500
        
        # Debug routes
        @self.flask_app.route('/api/debug/routes', methods=['GET'])
        def list_routes():
            routes = []
            for rule in self.flask_app.url_map.iter_rules():
                routes.append({
                    'endpoint': rule.endpoint,
                    'methods': list(rule.methods),
                    'rule': rule.rule
                })
            return jsonify({'routes': routes})
        
        @self.flask_app.route('/test', methods=['GET'])
        def test_endpoint():
            return jsonify({
                'status': 'success',
                'message': 'Test endpoint reached successfully',
                'timestamp': datetime.now().isoformat()
            })
    
    def _setup_socket_events(self) -> None:
        """Setup WebSocket event handlers."""
        
        @self.socketio.on('connect')
        def handle_connect():
            print(f"Client connected: {request.sid}")
            emit('connected', {'socket_id': request.sid})
        
        @self.socketio.on('disconnect')
        def handle_disconnect():
            print(f"Client disconnected: {request.sid}")
            self._handle_player_disconnect(request.sid)
        
        @self.socketio.on('join_campaign')
        def handle_join_campaign(data):
            player_id = data.get('player_id')
            campaign_name = data.get('campaign_name')
            player_name = data.get('player_name')
            character_id = data.get('character_id')
            
            if not all([player_id, campaign_name, player_name]):
                emit('error', {'message': 'Missing required fields'})
                return
            
            player = Player(
                id=player_id,
                name=player_name,
                socket_id=request.sid,
                character_id=character_id
            )
            
            self.players[player_id] = player
            self.socket_to_player[request.sid] = player_id
            
            join_room(campaign_name)
            
            if campaign_name not in self.campaign_rooms:
                self.campaign_rooms[campaign_name] = set()
            self.campaign_rooms[campaign_name].add(player_id)
            
            try:
                if self.game_state.campaign_name != campaign_name:
                    self.game_state = GameState(campaign_name, self.game_state.storage)
            except Exception as e:
                emit('error', {'message': f'Failed to load campaign: {str(e)}'})
                return
            
            emit('campaign_joined', {
                'campaign_name': campaign_name,
                'player_id': player_id,
                'game_state': self._get_full_game_state()
            })
            
            emit('player_joined', {
                'player_id': player_id,
                'player_name': player_name
            }, room=campaign_name, include_self=False)
        
        @self.socketio.on('player_action')
        def handle_player_action(data):
            player_id = data.get('player_id')
            action = data.get('action', '').strip()
            campaign_name = data.get('campaign_name')
            character_name = data.get('character_name', '').strip()
            
            if not action or not player_id:
                emit('error', {'message': 'Invalid action data'})
                return
            
            player = self.players.get(player_id)
            if not player:
                emit('error', {'message': 'Player not found'})
                return
            
            player.last_activity = datetime.now()
            
            # Determine acting character
            acting_character = None
            if character_name:
                acting_character = self.game_state.get_character_by_name(character_name)
            elif player.character_id:
                acting_character = self.game_state.characters.get(player.character_id)
            else:
                active_chars = self.game_state.get_active_characters()
                if active_chars:
                    acting_character = active_chars[0]
            
            acting_character_name = acting_character.name if acting_character else character_name
            
            try:
                context = self.game_state.get_context_summary(acting_character_name)
                ai_response = self.ai_engine.generate_dm_response(context, action)
                
                action_description = f"{acting_character_name or player.name}: {action}"
                self.game_state.log_event("player_action", action_description)
                self.game_state.log_event("dm_response", ai_response)
                
                response_data = {
                    'player_id': player_id,
                    'player_name': player.name,
                    'character_name': acting_character_name,
                    'action': action,
                    'dm_response': ai_response,
                    'timestamp': datetime.now().isoformat(),
                    'game_state': self._get_full_game_state()
                }
                
                self._broadcast_to_campaign(campaign_name, 'action_response', response_data)
                
            except Exception as e:
                character_context = f"for {acting_character_name}" if acting_character_name else ""
                fallback_response = f"The AI Dungeon Master encountered an error processing the action '{action}' {character_context}. Error: {str(e)}"
                
                response_data = {
                    'player_id': player_id,
                    'player_name': player.name,
                    'character_name': acting_character_name,
                    'action': action,
                    'dm_response': fallback_response,
                    'timestamp': datetime.now().isoformat(),
                    'game_state': self._get_full_game_state()
                }
                
                try:
                    self._broadcast_to_campaign(campaign_name, 'action_response', response_data)
                except Exception as broadcast_error:
                    emit('error', {'message': f'Failed to process action: {str(e)}'})
    
    def _get_full_game_state(self) -> Dict[str, Any]:
        """Get complete game state for client synchronization."""
        location = self.game_state.get_current_location()
        characters = self.game_state.get_active_characters()
        npcs = self.game_state.get_npcs_at_location()
        available_quests = self.game_state.get_available_quests()
        active_quests = [q for q in self.game_state.quests.values() if q.status == "active"]
        
        return {
            'campaign_name': self.game_state.campaign_name,
            'location': {
                'id': location.id if location else '',
                'name': location.name if location else 'Unknown',
                'description': location.description if location else '',
                'features': location.features if location else [],
                'connections': location.connections if location else {}
            },
            'characters': [self._character_to_dict(char) for char in characters],
            'npcs': [self._npc_to_dict(npc) for npc in npcs],
            'quests': {
                'available': [self._quest_to_dict(q) for q in available_quests],
                'active': [self._quest_to_dict(q) for q in active_quests]
            },
            'combat': {
                'active': self.game_state.in_combat,
                'current_turn': self.game_state.combat_engine.get_current_actor() if self.game_state.in_combat else None,
                'round': self.game_state.combat_engine.round_number if self.game_state.in_combat else 0,
                'initiative_order': self.game_state.combat_engine.initiative_order if self.game_state.in_combat else []
            },
            'players': [self._player_to_dict(player) for player in self.players.values()],
            'timestamp': datetime.now().isoformat()
        }
    
    def _character_to_dict(self, character: Character) -> Dict[str, Any]:
        """Convert Character to dictionary."""
        return {
            'id': character.id,
            'name': character.name,
            'race': character.race.value,
            'character_class': character.character_class.value,
            'background': character.background,
            'level': character.level,
            'experience': character.experience,
            'ability_scores': character.ability_scores.to_dict(),
            'hp': {
                'current': character.current_hp,
                'max': character.max_hp,
                'temporary': character.temporary_hp
            },
            'ac': character.armor_class,
            'initiative_bonus': character.initiative_bonus,
            'speed': character.speed,
            'conditions': character.conditions,
            'proficiencies': {
                'skills': character.skill_proficiencies,
                'saves': character.save_proficiencies
            }
        }
    
    def _npc_to_dict(self, npc) -> Dict[str, Any]:
        """Convert NPC to dictionary."""
        return {
            'id': npc.id,
            'name': npc.name,
            'description': npc.description,
            'personality': npc.personality,
            'attitude': npc.attitude,
            'quest_giver': npc.quest_giver,
            'merchant': npc.merchant
        }
    
    def _quest_to_dict(self, quest) -> Dict[str, Any]:
        """Convert Quest to dictionary."""
        return {
            'id': quest.id,
            'title': quest.title,
            'description': quest.description,
            'objectives': quest.objectives,
            'completed_objectives': quest.completed_objectives,
            'status': quest.status,
            'level_requirement': quest.level_requirement,
            'rewards': {
                'xp': quest.reward_xp,
                'gp': quest.reward_gp
            }
        }
    
    def _player_to_dict(self, player: Player) -> Dict[str, Any]:
        """Convert Player to dictionary with serializable datetime objects."""
        return {
            'id': player.id,
            'name': player.name,
            'socket_id': player.socket_id,
            'character_id': player.character_id,
            'is_dm': player.is_dm,
            'connected_at': player.connected_at.isoformat() if player.connected_at else None,
            'last_activity': player.last_activity.isoformat() if player.last_activity else None
        }
    
    def _broadcast_to_campaign(self, campaign_name: str, event: str, data: Dict[str, Any]) -> None:
        """Broadcast event to all players in a campaign."""
        self.socketio.emit(event, data, room=campaign_name)
    
    def _handle_player_disconnect(self, socket_id: str) -> None:
        """Handle player disconnection."""
        player_id = self.socket_to_player.get(socket_id)
        if not player_id:
            return
        
        player = self.players.get(player_id)
        if player:
            for campaign_name, player_ids in self.campaign_rooms.items():
                if player_id in player_ids:
                    self.socketio.emit('player_left', {
                        'player_id': player_id,
                        'player_name': player.name
                    }, room=campaign_name)
                    
                    player_ids.discard(player_id)
                    leave_room(campaign_name, sid=socket_id)
        
        self.players.pop(player_id, None)
        self.socket_to_player.pop(socket_id, None)
    
    def _remove_player_from_campaign(self, player_id: str, campaign_name: str) -> None:
        """Remove player from campaign."""
        if campaign_name in self.campaign_rooms:
            self.campaign_rooms[campaign_name].discard(player_id)
            
            player = self.players.get(player_id)
            if player:
                leave_room(campaign_name, sid=player.socket_id)
                
                self.socketio.emit('player_left', {
                    'player_id': player_id,
                    'player_name': player.name
                }, room=campaign_name)
    
    def _get_player_campaign(self, player_id: str) -> Optional[str]:
        """Get the campaign a player is currently in."""
        for campaign_name, player_ids in self.campaign_rooms.items():
            if player_id in player_ids:
                return campaign_name
        return None
    
    def start_server(self, host: str = '127.0.0.1', port: int = 5000, debug: bool = False) -> None:
        """Start the multiplayer server."""
        if not FLASK_AVAILABLE:
            print("❌ Flask not available. Install with: pip install flask flask-socketio flask-cors")
            return
        
        print(f"🌐 Starting Ellinox DM Multiplayer Server")
        print(f"📡 Server: http://{host}:{port}")
        print(f"🎮 React Frontend: http://localhost:3000")
        print("-" * 50)
        
        self.socketio.run(
            self.flask_app, 
            host=host, 
            port=port, 
            debug=debug,
            use_reloader=False,
            log_output=True
        )