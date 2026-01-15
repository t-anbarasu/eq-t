import { Sparkles, Star, Trophy, Crown, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface XPBadgeProps {
  xp: number;
  level: number;
  showLevel?: boolean;
  size?: "sm" | "md" | "lg";
}

const levelIcons = [Zap, Star, Sparkles, Trophy, Crown];

export function XPBadge({ xp, level, showLevel = true, size = "md" }: XPBadgeProps) {
  const LevelIcon = levelIcons[Math.min(Math.floor((level - 1) / 5), levelIcons.length - 1)];
  
  const sizeClasses = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-3 py-1",
    lg: "text-base px-4 py-1.5",
  };

  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  };

  return (
    <div className="flex items-center gap-2">
      <Badge 
        variant="secondary" 
        className={`${sizeClasses[size]} font-medium`}
        data-testid="badge-xp"
      >
        <Sparkles className={`${iconSizes[size]} mr-1 text-amber-500`} />
        {xp.toLocaleString()} XP
      </Badge>
      {showLevel && (
        <Badge 
          variant="outline" 
          className={`${sizeClasses[size]} font-medium border-primary/30`}
          data-testid="badge-level"
        >
          <LevelIcon className={`${iconSizes[size]} mr-1 text-primary`} />
          Level {level}
        </Badge>
      )}
    </div>
  );
}

export function calculateLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

export function xpToNextLevel(xp: number): number {
  const currentLevelXp = (calculateLevel(xp) - 1) * 100;
  return 100 - (xp - currentLevelXp);
}

export function levelProgress(xp: number): number {
  const currentLevelXp = (calculateLevel(xp) - 1) * 100;
  return ((xp - currentLevelXp) / 100) * 100;
}
