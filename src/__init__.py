# Ellinox DM Package
"""
Ellinox DM - AI-Powered Dungeon Master Package

This package contains all the core modules for the multiplayer D&D AI DM application.
"""

__version__ = "1.0.0"
__author__ = "Ellinox DM Team"
__description__ = "AI-Powered Multiplayer Dungeon Master for D&D 5e"

# Package imports for easier access
from .config import Config
from .game_state import GameState
from .ai_engine import AIEngine
from .rules import DiceEngine, RulesEngine, CombatEngine
from .storage import StorageManager

# Optional imports (graceful failure if dependencies missing)
try:
    from .interface import GameInterface
except ImportError:
    GameInterface = None

try:
    from .multiplayer_interface import MultiplayerInterface
except ImportError:
    MultiplayerInterface = None

__all__ = [
    'Config',
    'GameState', 
    'AIEngine',
    'DiceEngine',
    'RulesEngine',
    'CombatEngine',
    'StorageManager',
    'GameInterface',
    'MultiplayerInterface'
]