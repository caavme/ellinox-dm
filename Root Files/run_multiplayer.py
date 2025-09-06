
#!/usr/bin/env python3
"""
Multiplayer server launcher for Ellinox DM
"""

import os
import sys
from pathlib import Path

# Add the current directory to Python path
sys.path.insert(0, str(Path(__file__).parent))

from src.multiplayer_interface import MultiplayerInterface
from src.game_state import GameState
from src.storage import StorageManager
from src.ai_engine import AIEngine
from src.config import Config


def main():
    """Main entry point for the multiplayer server."""
    
    # Load configuration
    config = Config("config.json")
    
    print("?? Starting Ellinox DM Multiplayer Server")
    print("=" * 50)
    
    try:
        # Initialize storage manager
        storage = StorageManager(config.get("storage", {}))
        print(f"?? Storage: {storage.storage_type.upper()}")
        
        # Initialize AI engine
        ai_engine = AIEngine(config.get("ai", {}))
        print(f"?? AI Engine: {ai_engine.get_engine_info()}")
        
        # Initialize game state with default campaign
        game_state = GameState("default_campaign", storage)
        print(f"?? Default Campaign: {game_state.campaign_name}")
        
        # Initialize multiplayer interface
        interface = MultiplayerInterface(game_state, ai_engine, config)
        
        # Start the server
        host = "0.0.0.0"  # Allow external connections
        port = int(os.getenv("PORT", 5000))
        debug = config.get("interface.web_debug", False)
        
        print(f"?? Server starting on http://{host}:{port}")
        print(f"?? React Frontend: http://localhost:3000")
        print(f"?? API Endpoints: http://{host}:{port}/api/")
        print("-" * 50)
        print("?? Open your browser and navigate to the React app!")
        
        interface.start_server(host=host, port=port, debug=debug)
        
    except KeyboardInterrupt:
        print("\n?? Server shutting down...")
    except Exception as e:
        print(f"? Error: {e}")
        sys.exit(1)


if __name__ == "__main__":
    main()