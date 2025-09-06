"""
Storage management for campaign data persistence
"""

import json
import sqlite3
import os
import shutil
from pathlib import Path
from typing import Dict, Any, Optional, List
from datetime import datetime


class StorageManager:
    """Manages persistence of campaign data."""
    
    def __init__(self, config: Dict[str, Any]):
        self.storage_type = config.get("type", "json").lower()
        self.data_dir = Path(config.get("data_dir", "data"))
        self.backup_enabled = config.get("backup_enabled", True)
        self.max_backups = config.get("max_backups", 10)
        
        # Ensure data directory exists
        self.data_dir.mkdir(parents=True, exist_ok=True)
        
        if self.storage_type == "sqlite":
            self.db_path = self.data_dir / "campaigns.db"
            self._init_database()
    
    def _init_database(self) -> None:
        """Initialize SQLite database with required tables."""
        try:
            with sqlite3.connect(self.db_path) as conn:
                conn.execute("""
                    CREATE TABLE IF NOT EXISTS campaigns (
                        name TEXT PRIMARY KEY,
                        data TEXT NOT NULL,
                        created_at TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    )
                """)
                conn.commit()
        except Exception as e:
            print(f"Error initializing database: {e}")
            raise
    
    def save_campaign(self, campaign_name: str, data: Dict[str, Any]) -> None:
        """Save campaign data."""
        if self.backup_enabled:
            self._create_backup(campaign_name)
        
        if self.storage_type == "json":
            self._save_json_campaign(campaign_name, data)
        elif self.storage_type == "sqlite":
            self._save_sqlite_campaign(campaign_name, data)
        else:
            raise ValueError(f"Unsupported storage type: {self.storage_type}")
    
    def load_campaign(self, campaign_name: str) -> Optional[Dict[str, Any]]:
        """Load campaign data."""
        try:
            if self.storage_type == "json":
                return self._load_json_campaign(campaign_name)
            elif self.storage_type == "sqlite":
                return self._load_sqlite_campaign(campaign_name)
            else:
                raise ValueError(f"Unsupported storage type: {self.storage_type}")
        except Exception as e:
            print(f"Error loading campaign {campaign_name}: {e}")
            return None
    
    def list_campaigns(self) -> List[str]:
        """List available campaigns."""
        try:
            if self.storage_type == "json":
                return self._list_json_campaigns()
            elif self.storage_type == "sqlite":
                return self._list_sqlite_campaigns()
            else:
                return []
        except Exception as e:
            print(f"Error listing campaigns: {e}")
            return []
    
    def delete_campaign(self, campaign_name: str) -> bool:
        """Delete a campaign."""
        try:
            if self.storage_type == "json":
                return self._delete_json_campaign(campaign_name)
            elif self.storage_type == "sqlite":
                return self._delete_sqlite_campaign(campaign_name)
            else:
                return False
        except Exception as e:
            print(f"Error deleting campaign {campaign_name}: {e}")
            return False
    
    def _save_json_campaign(self, campaign_name: str, data: Dict[str, Any]) -> None:
        """Save campaign to JSON file."""
        filename = self.data_dir / f"{campaign_name}.json"
        with open(filename, 'w') as f:
            json.dump(data, f, indent=2, default=str)
    
    def _load_json_campaign(self, campaign_name: str) -> Optional[Dict[str, Any]]:
        """Load campaign from JSON file."""
        filename = self.data_dir / f"{campaign_name}.json"
        if not filename.exists():
            return None
        
        with open(filename, 'r') as f:
            return json.load(f)
    
    def _list_json_campaigns(self) -> List[str]:
        """List JSON campaigns."""
        campaigns = []
        for file_path in self.data_dir.glob("*.json"):
            if not file_path.name.startswith("backup_"):
                campaigns.append(file_path.stem)
        return campaigns
    
    def _delete_json_campaign(self, campaign_name: str) -> bool:
        """Delete JSON campaign file."""
        filename = self.data_dir / f"{campaign_name}.json"
        if filename.exists():
            filename.unlink()
            return True
        return False
    
    def _save_sqlite_campaign(self, campaign_name: str, data: Dict[str, Any]) -> None:
        """Save campaign to SQLite database."""
        with sqlite3.connect(self.db_path) as conn:
            now = datetime.now().isoformat()
            data_json = json.dumps(data, default=str)
            
            conn.execute("""
                INSERT OR REPLACE INTO campaigns (name, data, created_at, updated_at)
                VALUES (?, ?, COALESCE((SELECT created_at FROM campaigns WHERE name = ?), ?), ?)
            """, (campaign_name, data_json, campaign_name, now, now))
            conn.commit()
    
    def _load_sqlite_campaign(self, campaign_name: str) -> Optional[Dict[str, Any]]:
        """Load campaign from SQLite database."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute("SELECT data FROM campaigns WHERE name = ?", (campaign_name,))
            row = cursor.fetchone()
            
            if row:
                return json.loads(row[0])
            return None
    
    def _list_sqlite_campaigns(self) -> List[str]:
        """List SQLite campaigns."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute("SELECT name FROM campaigns ORDER BY updated_at DESC")
            return [row[0] for row in cursor.fetchall()]
    
    def _delete_sqlite_campaign(self, campaign_name: str) -> bool:
        """Delete SQLite campaign."""
        with sqlite3.connect(self.db_path) as conn:
            cursor = conn.execute("DELETE FROM campaigns WHERE name = ?", (campaign_name,))
            conn.commit()
            return cursor.rowcount > 0
    
    def _create_backup(self, campaign_name: str) -> None:
        """Create backup of campaign data."""
        try:
            if self.storage_type == "json":
                self._create_json_backup(campaign_name)
            elif self.storage_type == "sqlite":
                self._create_sqlite_backup()
            
            self._cleanup_old_backups()
            
        except Exception as e:
            print(f"Warning: Could not create backup: {e}")
    
    def _create_json_backup(self, campaign_name: str) -> None:
        """Create backup of JSON campaign file."""
        source_file = self.data_dir / f"{campaign_name}.json"
        if not source_file.exists():
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = self.data_dir / f"backup_{campaign_name}_{timestamp}.json"
        shutil.copy2(source_file, backup_file)
    
    def _create_sqlite_backup(self) -> None:
        """Create backup of SQLite database."""
        if not self.db_path.exists():
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        backup_file = self.data_dir / f"backup_campaigns_{timestamp}.db"
        shutil.copy2(self.db_path, backup_file)
    
    def _cleanup_old_backups(self) -> None:
        """Remove old backup files if exceeding max_backups."""
        backup_files = []
        
        if self.storage_type == "json":
            backup_files = list(self.data_dir.glob("backup_*.json"))
        elif self.storage_type == "sqlite":
            backup_files = list(self.data_dir.glob("backup_campaigns_*.db"))
        
        # Sort by modification time (oldest first)
        backup_files.sort(key=lambda x: x.stat().st_mtime)
        
        # Remove excess backups
        while len(backup_files) > self.max_backups:
            oldest = backup_files.pop(0)
            oldest.unlink()
            print(f"Removed old backup: {oldest.name}")
    
    def get_storage_info(self) -> Dict[str, Any]:
        """Get information about storage usage."""
        info = {
            "storage_type": self.storage_type,
            "data_dir": str(self.data_dir),
            "campaigns": len(self.list_campaigns()),
            "backup_enabled": self.backup_enabled
        }
        
        # Calculate storage size
        total_size = 0
        for file_path in self.data_dir.rglob("*"):
            if file_path.is_file():
                total_size += file_path.stat().st_size
        
        info["storage_size_mb"] = round(total_size / (1024 * 1024), 2)
        
        return info