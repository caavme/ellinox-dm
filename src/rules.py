
"""
D&D 5e rules engine and dice mechanics
"""

import random
from typing import Dict, List, Tuple, Optional, Any
from enum import Enum
from dataclasses import dataclass


class DiceType(Enum):
    """Standard D&D dice types."""
    D4 = 4
    D6 = 6
    D8 = 8
    D10 = 10
    D12 = 12
    D20 = 20
    D100 = 100


class AbilityScore(Enum):
    """D&D 5e ability scores."""
    STRENGTH = "strength"
    DEXTERITY = "dexterity"
    CONSTITUTION = "constitution"
    INTELLIGENCE = "intelligence"
    WISDOM = "wisdom"
    CHARISMA = "charisma"


class SkillType(Enum):
    """D&D 5e skills."""
    ACROBATICS = ("acrobatics", AbilityScore.DEXTERITY)
    ANIMAL_HANDLING = ("animal_handling", AbilityScore.WISDOM)
    ARCANA = ("arcana", AbilityScore.INTELLIGENCE)
    ATHLETICS = ("athletics", AbilityScore.STRENGTH)
    DECEPTION = ("deception", AbilityScore.CHARISMA)
    HISTORY = ("history", AbilityScore.INTELLIGENCE)
    INSIGHT = ("insight", AbilityScore.WISDOM)
    INTIMIDATION = ("intimidation", AbilityScore.CHARISMA)
    INVESTIGATION = ("investigation", AbilityScore.INTELLIGENCE)
    MEDICINE = ("medicine", AbilityScore.WISDOM)
    NATURE = ("nature", AbilityScore.INTELLIGENCE)
    PERCEPTION = ("perception", AbilityScore.WISDOM)
    PERFORMANCE = ("performance", AbilityScore.CHARISMA)
    PERSUASION = ("persuasion", AbilityScore.CHARISMA)
    RELIGION = ("religion", AbilityScore.INTELLIGENCE)
    SLEIGHT_OF_HAND = ("sleight_of_hand", AbilityScore.DEXTERITY)
    STEALTH = ("stealth", AbilityScore.DEXTERITY)
    SURVIVAL = ("survival", AbilityScore.WISDOM)


@dataclass
class DiceRoll:
    """Represents a dice roll result."""
    dice_count: int
    dice_type: int
    modifier: int
    rolls: List[int]
    total: int
    critical: bool = False
    fumble: bool = False
    description: str = ""


class DiceEngine:
    """Handles all dice rolling mechanics."""
    
    @staticmethod
    def roll_dice(count: int, dice_type: int, modifier: int = 0, 
                  advantage: bool = False, disadvantage: bool = False) -> DiceRoll:
        """Roll dice with optional advantage/disadvantage."""
        if advantage and disadvantage:
            advantage = disadvantage = False
        
        if dice_type == 20 and count == 1 and (advantage or disadvantage):
            # Roll twice for advantage/disadvantage
            roll1 = random.randint(1, dice_type)
            roll2 = random.randint(1, dice_type)
            
            if advantage:
                chosen_roll = max(roll1, roll2)
                rolls = [roll1, roll2]
            else:  # disadvantage
                chosen_roll = min(roll1, roll2)
                rolls = [roll1, roll2]
            
            total = chosen_roll + modifier
            critical = chosen_roll == 20
            fumble = chosen_roll == 1
            
        else:
            # Normal roll
            rolls = [random.randint(1, dice_type) for _ in range(count)]
            roll_sum = sum(rolls)
            total = roll_sum + modifier
            critical = dice_type == 20 and count == 1 and rolls[0] == 20
            fumble = dice_type == 20 and count == 1 and rolls[0] == 1
        
        return DiceRoll(
            dice_count=count,
            dice_type=dice_type,
            modifier=modifier,
            rolls=rolls,
            total=total,
            critical=critical,
            fumble=fumble
        )
    
    @staticmethod
    def parse_dice_notation(notation: str) -> DiceRoll:
        """Parse dice notation like '1d20+5' or '2d6+3'."""
        try:
            # Handle simple cases
            notation = notation.lower().strip()
            
            # Split on + or -
            parts = notation.replace('-', '+-').split('+')
            dice_part = parts[0]
            modifier = sum(int(p) for p in parts[1:] if p)
            
            # Parse dice part (e.g., "1d20", "2d6")
            if 'd' in dice_part:
                count_str, type_str = dice_part.split('d', 1)
                count = int(count_str) if count_str else 1
                dice_type = int(type_str)
            else:
                # Just a number (e.g., "+5")
                count = 0
                dice_type = 0
                modifier = int(dice_part)
            
            if count > 0:
                return DiceEngine.roll_dice(count, dice_type, modifier)
            else:
                # Just a modifier
                return DiceRoll(0, 0, modifier, [], modifier)
                
        except Exception:
            # Default to 1d20 if parsing fails
            return DiceEngine.roll_dice(1, 20, 0)


class RulesEngine:
    """Core D&D 5e rules implementation."""
    
    @staticmethod
    def calculate_modifier(ability_score: int) -> int:
        """Calculate ability modifier from score."""
        return (ability_score - 10) // 2
    
    @staticmethod
    def calculate_proficiency_bonus(level: int) -> int:
        """Calculate proficiency bonus by character level."""
        return 2 + (level - 1) // 4
    
    @staticmethod
    def make_ability_check(ability_score: int, proficiency_bonus: int = 0,
                          proficient: bool = False, advantage: bool = False,
                          disadvantage: bool = False) -> DiceRoll:
        """Make an ability check."""
        modifier = RulesEngine.calculate_modifier(ability_score)
        if proficient:
            modifier += proficiency_bonus
        
        return DiceEngine.roll_dice(1, 20, modifier, advantage, disadvantage)
    
    @staticmethod
    def make_skill_check(skill: SkillType, ability_scores: Dict[str, int],
                        level: int, skill_proficiencies: List[str],
                        advantage: bool = False, disadvantage: bool = False) -> DiceRoll:
        """Make a skill check."""
        skill_name, ability = skill.value
        ability_score = ability_scores.get(ability.value, 10)
        proficient = skill_name in skill_proficiencies
        proficiency_bonus = RulesEngine.calculate_proficiency_bonus(level)
        
        return RulesEngine.make_ability_check(
            ability_score, proficiency_bonus, proficient, advantage, disadvantage
        )
    
    @staticmethod
    def make_saving_throw(ability: AbilityScore, ability_scores: Dict[str, int],
                         level: int, save_proficiencies: List[str],
                         advantage: bool = False, disadvantage: bool = False) -> DiceRoll:
        """Make a saving throw."""
        ability_score = ability_scores.get(ability.value, 10)
        proficient = ability.value in save_proficiencies
        proficiency_bonus = RulesEngine.calculate_proficiency_bonus(level)
        
        return RulesEngine.make_ability_check(
            ability_score, proficiency_bonus, proficient, advantage, disadvantage
        )
    
    @staticmethod
    def make_attack_roll(attack_bonus: int, advantage: bool = False,
                        disadvantage: bool = False) -> DiceRoll:
        """Make an attack roll."""
        return DiceEngine.roll_dice(1, 20, attack_bonus, advantage, disadvantage)
    
    @staticmethod
    def roll_damage(damage_dice: str) -> DiceRoll:
        """Roll damage dice."""
        return DiceEngine.parse_dice_notation(damage_dice)
    
    @staticmethod
    def calculate_ac(base_ac: int, dex_modifier: int, armor_bonus: int = 0,
                    shield_bonus: int = 0, other_bonuses: int = 0) -> int:
        """Calculate Armor Class."""
        return base_ac + dex_modifier + armor_bonus + shield_bonus + other_bonuses
    
    @staticmethod
    def calculate_initiative(dex_modifier: int, bonus: int = 0) -> int:
        """Calculate initiative."""
        roll = DiceEngine.roll_dice(1, 20, dex_modifier + bonus)
        return roll.total


class CombatEngine:
    """Handles combat mechanics and initiative."""
    
    def __init__(self):
        self.initiative_order: List[Tuple[str, int]] = []
        self.current_turn: int = 0
        self.round_number: int = 1
    
    def roll_initiative(self, participants: Dict[str, Dict[str, Any]]) -> List[Tuple[str, int]]:
        """Roll initiative for all combat participants."""
        initiatives = []
        
        for name, stats in participants.items():
            dex_mod = RulesEngine.calculate_modifier(stats.get("dexterity", 10))
            initiative_bonus = stats.get("initiative_bonus", 0)
            initiative = RulesEngine.calculate_initiative(dex_mod, initiative_bonus)
            initiatives.append((name, initiative))
        
        # Sort by initiative (highest first)
        initiatives.sort(key=lambda x: x[1], reverse=True)
        self.initiative_order = initiatives
        self.current_turn = 0
        self.round_number = 1
        
        return initiatives
    
    def get_current_actor(self) -> Optional[str]:
        """Get the name of the current actor."""
        if not self.initiative_order:
            return None
        return self.initiative_order[self.current_turn][0]
    
    def next_turn(self) -> str:
        """Advance to the next turn."""
        if not self.initiative_order:
            return ""
        
        self.current_turn += 1
        if self.current_turn >= len(self.initiative_order):
            self.current_turn = 0
            self.round_number += 1
        
        current_actor = self.get_current_actor()
        return f"Round {self.round_number}, {current_actor}'s turn"
    
    def resolve_attack(self, attacker: Dict[str, Any], target: Dict[str, Any],
                      weapon_damage: str = "1d6", attack_bonus: int = 0) -> Dict[str, Any]:
        """Resolve an attack between two participants."""
        # Make attack roll
        attack_roll = RulesEngine.make_attack_roll(attack_bonus)
        target_ac = target.get("ac", 10)
        
        result = {
            "attack_roll": attack_roll,
            "target_ac": target_ac,
            "hit": attack_roll.total >= target_ac,
            "damage": 0,
            "damage_roll": None,
            "critical": attack_roll.critical
        }
        
        if result["hit"]:
            # Roll damage
            damage_roll = RulesEngine.roll_damage(weapon_damage)
            if attack_roll.critical:
                # Double damage dice on critical hit
                crit_damage = RulesEngine.roll_damage(weapon_damage)
                damage_roll.total += sum(crit_damage.rolls)
                damage_roll.rolls.extend(crit_damage.rolls)
                damage_roll.critical = True
            
            result["damage"] = damage_roll.total
            result["damage_roll"] = damage_roll
        
        return result