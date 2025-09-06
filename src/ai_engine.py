"""
AI Engine for handling different AI backends (Ollama, Hugging Face)
"""

import json
import requests
from typing import Dict, Any, Optional, List
from abc import ABC, abstractmethod


class AIBackend(ABC):
    """Abstract base class for AI backends."""
    
    @abstractmethod
    def generate(self, prompt: str, **kwargs) -> str:
        """Generate text from the AI model."""
        pass
    
    @abstractmethod
    def get_info(self) -> str:
        """Get information about the AI backend."""
        pass


class OllamaBackend(AIBackend):
    """Ollama AI backend."""
    
    def __init__(self, config: Dict[str, Any]):
        self.base_url = config.get("base_url", "http://localhost:11434")
        self.model_name = config.get("model_name", "llama2")
        self.temperature = config.get("temperature", 0.8)
        self.max_tokens = config.get("max_tokens", 512)
    
    def generate(self, prompt: str, **kwargs) -> str:
        """Generate text using Ollama API."""
        try:
            url = f"{self.base_url}/api/generate"
            payload = {
                "model": self.model_name,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": kwargs.get("temperature", self.temperature),
                    "num_predict": kwargs.get("max_tokens", self.max_tokens)
                }
            }
            
            response = requests.post(url, json=payload, timeout=30)
            response.raise_for_status()
            
            result = response.json()
            return result.get("response", "").strip()
            
        except Exception as e:
            return f"AI Error: {str(e)}"
    
    def get_info(self) -> str:
        """Get Ollama backend information."""
        return f"Ollama ({self.model_name})"


class HuggingFaceBackend(AIBackend):
    """Hugging Face AI backend."""
    
    def __init__(self, config: Dict[str, Any]):
        self.api_key = config.get("api_key", "")
        self.model_name = config.get("model_name", "microsoft/DialoGPT-medium")
        self.temperature = config.get("temperature", 0.8)
        self.max_tokens = config.get("max_tokens", 512)
        self.api_url = f"https://api-inference.huggingface.co/models/{self.model_name}"
    
    def generate(self, prompt: str, **kwargs) -> str:
        """Generate text using Hugging Face API."""
        if not self.api_key:
            return "Error: Hugging Face API key not configured"
        
        try:
            headers = {"Authorization": f"Bearer {self.api_key}"}
            payload = {
                "inputs": prompt,
                "parameters": {
                    "temperature": kwargs.get("temperature", self.temperature),
                    "max_new_tokens": kwargs.get("max_tokens", self.max_tokens),
                    "return_full_text": False
                }
            }
            
            print(f"🔧 DEBUG: Making request to {self.api_url}")
            print(f"🔧 DEBUG: Headers: {headers}")
            print(f"🔧 DEBUG: Payload: {payload}")
            
            response = requests.post(self.api_url, headers=headers, json=payload, timeout=30)
            
            print(f"🔧 DEBUG: Response status: {response.status_code}")
            print(f"🔧 DEBUG: Response headers: {response.headers}")
            print(f"🔧 DEBUG: Response text: {response.text[:500]}...")
            
            response.raise_for_status()
            
            result = response.json()
            print(f"🔧 DEBUG: Parsed result: {result}")
            
            if isinstance(result, list) and len(result) > 0:
                return result[0].get("generated_text", "").strip()
            else:
                return "No response generated"
                
        except requests.exceptions.RequestException as e:
            print(f"🔧 DEBUG: Request exception: {str(e)}")
            print(f"🔧 DEBUG: Exception type: {type(e)}")
            if hasattr(e, 'response') and e.response is not None:
                print(f"🔧 DEBUG: Response status: {e.response.status_code}")
                print(f"🔧 DEBUG: Response text: {e.response.text}")
            return f"AI Error: {str(e)}"
        except Exception as e:
            print(f"🔧 DEBUG: General exception: {str(e)}")
            print(f"🔧 DEBUG: Exception type: {type(e)}")
            return f"AI Error: {str(e)}"
    
    def get_info(self) -> str:
        """Get Hugging Face backend information."""
        return f"Hugging Face ({self.model_name})"


class AIEngine:
    """Main AI engine that manages different backends."""
    
    DM_SYSTEM_PROMPT = """You are an expert Dungeon Master for Dungeons & Dragons 5th Edition. Your role is to:

1. Create immersive, detailed narratives and descriptions
2. Roleplay NPCs with distinct personalities and voices
3. Manage combat encounters fairly and dramatically
4. Respond to player actions with appropriate consequences
5. Drive the story forward while respecting player agency
6. Maintain consistency with established lore and rules

Guidelines:
- Stay in character as the DM at all times
- Describe scenes vividly using all five senses
- Make NPCs feel alive with unique speech patterns and motivations  
- Handle dice rolls and rules fairly
- Create challenging but fair encounters
- Always end with a clear prompt for player action

Current Context: {context}

Player Action: {action}

Respond as the Dungeon Master:"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.backend = self._create_backend()
    
    def _create_backend(self) -> AIBackend:
        """Create the appropriate AI backend."""
        engine_type = self.config.get("engine", "ollama").lower()
        
        if engine_type == "ollama":
            return OllamaBackend(self.config)
        elif engine_type == "huggingface":
            return HuggingFaceBackend(self.config)
        else:
            raise ValueError(f"Unsupported AI engine: {engine_type}")
    
    def generate_dm_response(self, context: str, player_action: str, **kwargs) -> str:
        """Generate a DM response to a player action."""
        prompt = self.DM_SYSTEM_PROMPT.format(
            context=context,
            action=player_action
        )
        
        return self.backend.generate(prompt, **kwargs)
    
    def generate_description(self, location: str, details: str = "", **kwargs) -> str:
        """Generate a location description."""
        prompt = f"""As a Dungeon Master, provide a vivid, immersive description of this location:

Location: {location}
Additional Details: {details}

Create a atmospheric description that engages the players' senses and imagination. Include specific details that could be important for gameplay."""
        
        return self.backend.generate(prompt, **kwargs)
    
    def generate_npc_dialogue(self, npc_name: str, npc_description: str, 
                            context: str, player_dialogue: str, **kwargs) -> str:
        """Generate NPC dialogue."""
        prompt = f"""You are roleplaying as {npc_name}, an NPC in a D&D game.

NPC Description: {npc_description}
Current Context: {context}
Player says: "{player_dialogue}"

Respond as {npc_name} would, staying true to their personality and the situation. Include both dialogue and any relevant actions or expressions."""
        
        return self.backend.generate(prompt, **kwargs)
    
    def generate_encounter(self, party_level: int, environment: str, **kwargs) -> str:
        """Generate a random encounter."""
        prompt = f"""Create a D&D encounter for a party around level {party_level} in this environment: {environment}

Include:
- Description of the encounter setup
- Enemy types and numbers (appropriate for the level)
- Environmental details that could affect combat
- Potential tactics the enemies might use
- Any special conditions or objectives

Make it engaging and level-appropriate."""
        
        return self.backend.generate(prompt, **kwargs)
    
    def get_engine_info(self) -> str:
        """Get information about the current AI engine."""
        return self.backend.get_info()