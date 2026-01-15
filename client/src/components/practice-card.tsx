import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, Sparkles, Play, CheckCircle2 } from "lucide-react";
import type { MicroPractice, Skill } from "@shared/schema";

interface PracticeCardProps {
  practice: MicroPractice;
  skill?: Skill;
  onStart?: () => void;
  isCompleted?: boolean;
  compact?: boolean;
}

const difficultyColors = {
  beginner: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  intermediate: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  advanced: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export function PracticeCard({ 
  practice, 
  skill, 
  onStart, 
  isCompleted = false,
  compact = false,
}: PracticeCardProps) {
  if (compact) {
    return (
      <div 
        className={`flex items-center justify-between p-4 rounded-md border ${
          isCompleted ? "bg-muted/50" : "bg-card"
        }`}
        data-testid={`practice-item-${practice.id}`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {isCompleted ? (
            <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
          ) : (
            <div 
              className="h-5 w-5 rounded-full border-2 border-muted-foreground/30 flex-shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className={`font-medium truncate ${isCompleted ? "line-through text-muted-foreground" : ""}`}>
              {practice.name}
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{practice.estimatedMinutes} min</span>
              <Sparkles className="h-3 w-3 ml-1" />
              <span>+{practice.xpReward} XP</span>
            </div>
          </div>
        </div>
        {onStart && !isCompleted && (
          <Button 
            size="sm" 
            onClick={onStart}
            data-testid={`button-start-practice-${practice.id}`}
          >
            <Play className="h-4 w-4" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <Card 
      className={isCompleted ? "opacity-75" : ""} 
      data-testid={`practice-card-${practice.id}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold leading-tight">{practice.name}</h4>
            {skill && (
              <p className="text-sm text-muted-foreground mt-0.5">
                {skill.name}
              </p>
            )}
          </div>
          {isCompleted && (
            <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {practice.description}
        </p>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge 
            variant="outline" 
            className={`text-xs ${difficultyColors[practice.difficulty]}`}
          >
            {practice.difficulty}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            {practice.estimatedMinutes} min
          </Badge>
          <Badge variant="secondary" className="text-xs">
            <Sparkles className="h-3 w-3 mr-1" />
            +{practice.xpReward} XP
          </Badge>
        </div>

        {onStart && !isCompleted && (
          <Button 
            className="w-full" 
            onClick={onStart}
            data-testid={`button-start-practice-${practice.id}`}
          >
            <Play className="h-4 w-4 mr-2" />
            Start Practice
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
