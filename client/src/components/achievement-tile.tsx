import { Award, Lock, Trophy, Star, Zap, Target, Flame, Crown, Heart, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { AchievementWithStatus } from "@shared/schema";

interface AchievementTileProps {
  achievement: AchievementWithStatus;
  size?: "sm" | "md";
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  award: Award,
  trophy: Trophy,
  star: Star,
  zap: Zap,
  target: Target,
  flame: Flame,
  crown: Crown,
  heart: Heart,
  users: Users,
};

export function AchievementTile({ achievement, size = "md" }: AchievementTileProps) {
  const Icon = iconMap[achievement.icon] || Award;
  const isLocked = !achievement.earned;

  const sizeClasses = {
    sm: {
      card: "p-3",
      icon: "h-8 w-8",
      iconContainer: "p-2",
      title: "text-sm",
      description: "text-xs",
    },
    md: {
      card: "p-4",
      icon: "h-10 w-10",
      iconContainer: "p-3",
      title: "text-base",
      description: "text-sm",
    },
  };

  const config = sizeClasses[size];

  return (
    <Card 
      className={`${isLocked ? "opacity-60" : ""}`}
      data-testid={`achievement-tile-${achievement.id}`}
    >
      <CardContent className={`${config.card} flex items-center gap-3`}>
        <div 
          className={`${config.iconContainer} rounded-full ${
            isLocked 
              ? "bg-muted" 
              : "bg-amber-100 dark:bg-amber-900/30"
          }`}
        >
          {isLocked ? (
            <Lock className={`${config.icon} text-muted-foreground`} />
          ) : (
            <Icon className={`${config.icon} text-amber-600 dark:text-amber-400`} />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className={`font-medium ${config.title} truncate ${isLocked ? "text-muted-foreground" : ""}`}>
            {achievement.name}
          </h4>
          <p className={`${config.description} text-muted-foreground truncate`}>
            {isLocked ? achievement.requirement : achievement.description}
          </p>
          {achievement.earned && achievement.earnedAt && (
            <p className="text-xs text-muted-foreground mt-1">
              Earned {new Date(achievement.earnedAt).toLocaleDateString()}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
