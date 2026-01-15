import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressCircle } from "./progress-circle";
import { Play, CheckCircle2, Brain, Heart, Dumbbell, Lightbulb, Users, MessageSquare, Target, Sparkles, Moon } from "lucide-react";
import type { Skill, UserSkill } from "@shared/schema";

interface SkillCardProps {
  skill: Skill;
  userSkill?: UserSkill;
  onPractice?: () => void;
  onSelect?: () => void;
  isSelected?: boolean;
  showProgress?: boolean;
  todayPractices?: number;
  todayTarget?: number;
}

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  brain: Brain,
  heart: Heart,
  dumbbell: Dumbbell,
  lightbulb: Lightbulb,
  users: Users,
  message: MessageSquare,
  target: Target,
  sparkles: Sparkles,
  moon: Moon,
};

export function SkillCard({
  skill,
  userSkill,
  onPractice,
  onSelect,
  isSelected,
  showProgress = false,
  todayPractices = 0,
  todayTarget = 1,
}: SkillCardProps) {
  const Icon = iconMap[skill.icon] || Brain;
  const progressPercentage = showProgress && todayTarget > 0 
    ? Math.min((todayPractices / todayTarget) * 100, 100) 
    : 0;
  const isComplete = todayPractices >= todayTarget;

  return (
    <Card 
      className={`relative overflow-visible transition-all duration-200 ${
        isSelected ? "ring-2 ring-primary" : ""
      } ${onSelect ? "cursor-pointer hover-elevate" : ""}`}
      onClick={onSelect}
      data-testid={`skill-card-${skill.id}`}
    >
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-3">
          <div 
            className="p-2.5 rounded-md"
            style={{ backgroundColor: `${skill.color}20` }}
          >
            <Icon 
              className="h-5 w-5" 
              style={{ color: skill.color }} 
            />
          </div>
          {showProgress && (
            <ProgressCircle progress={progressPercentage} size="sm" showLabel={false} />
          )}
          {onSelect && (
            <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-colors ${
              isSelected 
                ? "border-primary bg-primary" 
                : "border-muted-foreground/30"
            }`}>
              {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-foreground" />}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <h3 className="font-semibold text-lg leading-tight">{skill.name}</h3>
          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
            {skill.description}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            {skill.category}
          </Badge>
          {userSkill && (
            <Badge variant="outline" className="text-xs">
              {userSkill.practicesCompleted} completed
            </Badge>
          )}
        </div>

        {showProgress && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Today&apos;s progress</span>
              <span className="font-medium">
                {todayPractices}/{todayTarget}
              </span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-500 rounded-full"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
        )}

        {onPractice && (
          <Button 
            className="w-full" 
            variant={isComplete ? "secondary" : "default"}
            onClick={(e) => {
              e.stopPropagation();
              onPractice();
            }}
            data-testid={`button-practice-${skill.id}`}
          >
            {isComplete ? (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Practice More
              </>
            ) : (
              <>
                <Play className="h-4 w-4 mr-2" />
                Practice Now
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
