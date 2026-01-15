import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AchievementTile } from "@/components/achievement-tile";
import { PageSkeleton } from "@/components/loading-skeleton";
import { Trophy, Lock } from "lucide-react";
import type { AchievementWithStatus } from "@shared/schema";

export default function UserAchievementsPage() {
  const { data: achievements, isLoading } = useQuery<AchievementWithStatus[]>({
    queryKey: ["/api/user/achievements"],
  });

  if (isLoading) {
    return <PageSkeleton />;
  }

  const earnedAchievements = achievements?.filter((a) => a.earned) || [];
  const lockedAchievements = achievements?.filter((a) => !a.earned) || [];

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Achievements</h1>
        <p className="text-muted-foreground mt-1">
          Track your progress and unlock badges
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-amber-100 dark:bg-amber-900/30">
              <Trophy className="h-6 w-6 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{earnedAchievements.length}</p>
              <p className="text-sm text-muted-foreground">Unlocked</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 rounded-full bg-muted">
              <Lock className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <p className="text-2xl font-bold">{lockedAchievements.length}</p>
              <p className="text-sm text-muted-foreground">Locked</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {earnedAchievements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Earned Achievements
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {earnedAchievements.map((achievement) => (
              <AchievementTile key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </div>
      )}

      {lockedAchievements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Lock className="h-5 w-5 text-muted-foreground" />
            Locked Achievements
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {lockedAchievements.map((achievement) => (
              <AchievementTile key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </div>
      )}

      {achievements?.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Trophy className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-lg mb-2">No achievements yet</h3>
            <p className="text-muted-foreground">
              Complete practices to unlock achievements
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
