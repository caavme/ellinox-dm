
#!/usr/bin/env python3
"""
Windows-optimized multiplayer server launcher for Ellinox DM
"""

import os
import sys
import socket
import webbrowser
import threading
import time
from pathlib import Path

# Windows-specific imports
try:
    import win32api
    import win32con
    import win32gui
    WINDOWS_EXTRAS = True
except ImportError:
    WINDOWS_EXTRAS = False

# Add the current directory to Python path
sys.path.insert(0, str(Path(__file__).parent))

from src.multiplayer_interface import MultiplayerInterface
from src.game_state import GameState
from src.storage import StorageManager
from src.ai_engine import AIEngine
from src.config import Config


def is_port_available(port: int) -> bool:
    """Check if a port is available on Windows."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            result = sock.connect_ex(('localhost', port))
            return result != 0
    except Exception:
        return False


def find_available_port(start_port: int = 5000, end_port: int = 5100) -> int:
    """Find an available port in the given range."""
    for port in range(start_port, end_port):
        if is_port_available(port):
            return port
    raise RuntimeError("No available ports found")


def open_browser_delayed(url: str, delay: int = 3):
    """Open browser after a delay."""
    time.sleep(delay)
    try:
        webbrowser.open(url)
    except Exception as e:
        print(f"Could not open browser automatically: {e}")
        print(f"Please manually open: {url}")


def setup_windows_console():
    """Setup Windows console for better display."""
    if WINDOWS_EXTRAS:
        try:
            # Set console title
            win32api.SetConsoleTitle("Ellinox DM - AI Dungeon Master")
            
            # Enable ANSI color codes on Windows 10+
            import ctypes
            kernel32 = ctypes.windll.kernel32
            kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)
        except Exception:
            pass
    
    # Set UTF-8 encoding for emoji support
    if sys.platform == 'win32':
        os.system('chcp 65001 > nul')


def check_windows_requirements():
    """Check Windows-specific requirements."""
    issues = []
    
    # Check Python version
    if sys.version_info < (3, 8):
        issues.append("Python 3.8+ is required")
    
    # Check if running from correct directory
    if not Path("config.json").exists() and not Path("src").exists():
        issues.append("Run from the project root directory")
    
    # Check Windows Firewall warning
    if WINDOWS_EXTRAS:
        issues.append("Windows Firewall may prompt for network access")
    
    return issues


def main():
    """Main entry point for the Windows multiplayer server."""
    
    # Setup Windows console
    setup_windows_console()
    
    print("🎲 Ellinox DM - AI-Powered Dungeon Master (Windows)")
    print("=" * 55)
    
    # Check requirements
    issues = check_windows_requirements()
    if issues:
        print("⚠️  Setup Issues:")
        for issue in issues:
            print(f"   • {issue}")
        print()
    
    try:
        # Load configuration
        config_path = "config.json"
        if not Path(config_path).exists():
            print("📝 Creating default configuration...")
            config = Config(config_path)
        else:
            config = Config(config_path)
        
        # Find available port
        try:
            port = int(os.getenv("PORT", 5000))
            if not is_port_available(port):
                print(f"⚠️  Port {port} is busy, finding alternative...")
                port = find_available_port()
                print(f"✓ Using port {port}")
        except Exception:
            port = 5000
        
        # Initialize storage manager
        storage = StorageManager(config.get("storage", {}))
        print(f"📁 Storage: {storage.storage_type.upper()}")
        
        # Initialize AI engine
        ai_engine = AIEngine(config.get("ai", {}))
        print(f"🤖 AI Engine: {ai_engine.get_engine_info()}")
        
        # Initialize game state with default campaign
        game_state = GameState("default_campaign", storage)
        print(f"🎮 Default Campaign: {game_state.campaign_name}")
        
        # Initialize multiplayer interface
        interface = MultiplayerInterface(game_state, ai_engine, config)
        
        # Server configuration
        host = os.getenv("HOST", "127.0.0.1")
        debug = config.get("interface.web_debug", False)
        
        print()
        print("🌐 Server Configuration:")
        print(f"   Host: {host}")
        print(f"   Port: {port}")
        print(f"   Debug: {debug}")
        print()
        
        # URLs
        backend_url = f"http://{host}:{port}"
        frontend_url = "http://localhost:3000"
        
        print("🚀 Starting server...")
        print(f"📡 Backend API: {backend_url}/api/")
        print(f"🌐 React Frontend: {frontend_url}")
        print()
        
        # Windows-specific instructions
        print("💡 Windows Tips:")
        print("   • Allow firewall access when prompted")
        print("   • Use Ctrl+C to stop the server")
        print("   • Check Windows Defender if issues occur")
        if not WINDOWS_EXTRAS:
            print("   • Install pywin32 for enhanced Windows support")
        print()
        
        # Auto-open browser (optional)
        auto_open = config.get("interface.auto_open_browser", True)
        if auto_open:
            print("🌐 Opening browser automatically...")
            browser_thread = threading.Thread(
                target=open_browser_delayed, 
                args=(frontend_url, 3)
            )
            browser_thread.daemon = True
            browser_thread.start()
        
        print("=" * 55)
        print("🎭 Ellinox DM Server Running!")
        print("Open your browser and navigate to the React app to start playing!")
        print("=" * 55)
        
        # Start the server
        interface.start_server(host=host, port=port, debug=debug)
        
    except KeyboardInterrupt:
        print("\n" + "=" * 55)
        print("👋 Ellinox DM Server stopped!")
        print("Thanks for playing!")
        print("=" * 55)
    except Exception as e:
        print(f"\n❌ Error: {e}")
        print("\n🔧 Troubleshooting:")
        print("   • Make sure all dependencies are installed")
        print("   • Check if ports 3000 and 5000 are available")
        print("   • Run setup-windows.bat if this is the first time")
        print("   • Check Windows Firewall settings")
        if WINDOWS_EXTRAS:
            print("   • Check Windows Event Viewer for detailed errors")
        
        input("\nPress Enter to exit...")
        sys.exit(1)


if __name__ == "__main__":
    main()