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
    
    # Clean up any problematic environment variables
    import os
    if 'WERKZEUG_RUN_MAIN' in os.environ:
        del os.environ['WERKZEUG_RUN_MAIN']
    if 'WERKZEUG_SERVER_FD' in os.environ:
        del os.environ['WERKZEUG_SERVER_FD']
    
    # Load configuration
    config = Config("config.json")
    
    print("🎲 Starting Ellinox DM Multiplayer Server")
    print("=" * 50)
    
    try:
        # Initialize storage manager
        storage = StorageManager(config.get("storage", {}))
        print(f"🗃️ Storage: {storage.storage_type.upper()}")
        
        # Initialize AI engine
        ai_engine = AIEngine(config.get("ai", {}))
        print(f"🤖 AI Engine: {ai_engine.get_engine_info()}")
        
        # Initialize game state with default campaign
        game_state = GameState("default_campaign", storage)
        print(f"📝 Default Campaign: {game_state.campaign_name}")
        
        # Initialize multiplayer interface
        interface = MultiplayerInterface(game_state, ai_engine, config)
        
        # Start the server - bind to all interfaces
        host = "0.0.0.0"  # This is correct
        port = int(os.getenv("PORT", 5000))
        debug = False  # Disable debug mode for production
        
        # Get your actual IP address for display
        import socket
        try:
            hostname = socket.gethostname()
            local_ip = socket.gethostbyname(hostname)
        except:
            local_ip = "localhost"
        
        print(f"🌐 Server starting on http://{host}:{port}")
        print(f"📱 Local access: http://localhost:{port}")
        print(f"🌍 External access: http://{local_ip}:{port}")
        print(f"🔗 Proxy access: https://srv.ednd.caav.me")
        print(f"🎮 React Frontend: http://localhost:3000")
        print(f"🌐 Proxy Frontend: https://ednd.caav.me")
        print("-" * 50)
        print("🎲 Ready for connections!")
        
        # Start with clean parameters - don't pass conflicting kwargs
        interface.start_server(
            host=host, 
            port=port, 
            debug=debug
            # Remove the conflicting kwargs
        )
        
    except KeyboardInterrupt:
        print("\n🛑 Server shutting down...")
    except Exception as e:
        print(f"❌ Error: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)


if __name__ == "__main__":
    main()