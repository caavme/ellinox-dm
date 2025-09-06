#!/usr/bin/env python3
"""
Ellinox DM - AI-Powered Dungeon Master
Main entry point for the D&D AI Dungeon Master application
"""

import sys
import os
import argparse
from pathlib import Path

# Add the current directory to Python path for imports
sys.path.insert(0, str(Path(__file__).parent))

from src.interface import GameInterface
from src.game_state import GameState
from src.storage import StorageManager
from src.ai_engine import AIEngine
from src.config import Config


def main():
    """Main entry point for the Ellinox DM application."""
    parser = argparse.ArgumentParser(description="Ellinox DM - AI-Powered Dungeon Master")
    parser.add_argument("--config", "-c", default="config.json", 
                       help="Configuration file path (default: config.json)")
    parser.add_argument("--campaign", default="default_campaign",
                       help="Campaign name to load/create (default: default_campaign)")
    parser.add_argument("--web", action="store_true",
                       help="Launch web interface instead of CLI")
    parser.add_argument("--port", type=int, default=5000,
                       help="Port for web interface (default: 5000)")
    
    args = parser.parse_args()
    
    try:
        # Load configuration
        config = Config(args.config)
        
        # Initialize storage manager
        storage = StorageManager(config.get("storage", {}))
        
        # Initialize AI engine
        ai_engine = AIEngine(config.get("ai", {}))
        
        # Load or create game state
        game_state = GameState(args.campaign, storage)
        
        # Initialize interface
        interface = GameInterface(game_state, ai_engine, config)
        
        print(f"🎲 Welcome to Ellinox DM!")
        print(f"📚 Campaign: {args.campaign}")
        print(f"🤖 AI Engine: {ai_engine.get_engine_info()}")
        print("-" * 50)
        
        if args.web:
            print(f"🌐 Starting web interface on http://localhost:{args.port}")
            interface.start_web_interface(port=args.port)
        else:
            print("💻 Starting CLI interface")
            interface.start_cli_interface()
            
    except KeyboardInterrupt:
        print("\n👋 Thank you for playing Ellinox DM!")
    except Exception as e:
        print(f"❌ Error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()
