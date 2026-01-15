import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { StatCard } from "@/components/stat-card";
import { SkillCard } from "@/components/skill-card";
import { PracticeCard } from "@/components/practice-card";
import { XPBadge, levelProgress } from "@/components/xp-badge";
import { StreakCounter } from "@/components/streak-counter";
import { ProgressCircle } from "@/components/progress-circle";
import { AchievementTile } from "@/components/achievement-tile";
import { DashboardSkeleton } from "@/components/loading-skeleton";
import { useToast } from "@/hooks/use-toast";
import { Sparkles, Target, Trophy, TrendingUp, CheckCircle2, Play, Loader2, PartyPopper } from "lucide-react";
import type { Skill, MicroPractice, UserSkill, AchievementWithStatus } from "@shared/schema";

interface DashboardData {
  user: {
    xp: number;
    level: number;
    currentStreak: number;
    longestStreak: number;
  };
  todayPractices: number;
  totalPractices: number;
  userSkills: (UserSkill & { skill: Skill; todayCompleted: number })[];
  recentAchievements: AchievementWithStatus[];
}

interface SkillPractices {
  skill: Skill;
  practices: (MicroPractice & { isCompleted: boolean })[];
}

export default function DashboardPage() {
  const { user, updateUser } = useAuth();
  const { toast } = useToast();
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [activePractice, setActivePractice] = useState<MicroPractice | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [earnedXP, setEarnedXP] = useState(0);
  const [journalEntry, setJournalEntry] = useState("");

  const { data: dashboardData, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/user/dashboard"],
  });

  const { data: skillPractices, isLoading: loadingPractices } = useQuery<SkillPractices>({
    queryKey: ["/api/user/skills", selectedSkill?.id, "practices"],
    enabled: !!selectedSkill,
  });

  const completePracticeMutation = useMutation({
    mutationFn: async ({ practiceId, skillId, notes }: { practiceId: string; skillId: string; notes?: string }) => {
      const response = await apiRequest("POST", "/api/user/practices/complete", { practiceId, skillId, notes: notes || null });
      return response.json();
    },
    onSuccess: (data) => {
      setEarnedXP(data.xpEarned);
      setShowCelebration(true);
      setActivePractice(null);
      setJournalEntry("");
      queryClient.invalidateQueries({ queryKey: ["/api/user/dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/skills", selectedSkill?.id, "practices"] });
      if (data.user) {
        updateUser(data.user);
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to complete practice",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handlePracticeSkill = (skill: Skill) => {
    setSelectedSkill(skill);
  };

  const handleStartPractice = (practice: MicroPractice) => {
    setActivePractice(practice);
  };

  const handleCompletePractice = () => {
    if (activePractice && selectedSkill) {
      completePracticeMutation.mutate({ 
        practiceId: activePractice.id, 
        skillId: selectedSkill.id,
        notes: journalEntry.trim() || undefined
      });
    }
  };

  const handleClosePracticeDialog = () => {
    setActivePractice(null);
    setJournalEntry("");
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <DashboardSkeleton />
      </div>
    );
  }

  const stats = dashboardData?.user;
  const todayGoal = dashboardData?.userSkills?.reduce((sum, us) => sum + us.skill.order, 0) || 3;
  const todayProgress = dashboardData?.todayPractices || 0;

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold">
              Welcome back, {user?.name?.split(" ")[0]}!
            </h1>
            <p className="text-muted-foreground mt-1">
              Ready to practice your EQ skills today?
            </p>
          </div>
          <div className="flex items-center gap-4">
            <StreakCounter streak={stats?.currentStreak || 0} size="lg" />
            <XPBadge xp={stats?.xp || 0} level={stats?.level || 1} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total XP"
          value={(stats?.xp || 0).toLocaleString()}
          icon={Sparkles}
          description={`Level ${stats?.level || 1}`}
        />
        <StatCard
          title="Current Streak"
          value={`${stats?.currentStreak || 0} days`}
          icon={TrendingUp}
          description={`Best: ${stats?.longestStreak || 0} days`}
        />
        <StatCard
          title="Today's Progress"
          value={`${todayProgress}/${todayGoal}`}
          icon={Target}
        />
        <StatCard
          title="Total Practices"
          value={dashboardData?.totalPractices || 0}
          icon={Trophy}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
          <div>
            <CardTitle className="text-xl">Today&apos;s Progress</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Complete your daily practices to maintain your streak
            </p>
          </div>
          <ProgressCircle
            progress={todayGoal > 0 ? (todayProgress / todayGoal) * 100 : 0}
            size="md"
          />
        </CardHeader>
        <CardContent>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-primary transition-all duration-500 rounded-full"
              style={{ width: `${Math.min((todayProgress / todayGoal) * 100, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-2 text-sm text-muted-foreground">
            <span>{todayProgress} completed</span>
            <span>{Math.max(todayGoal - todayProgress, 0)} remaining</span>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">Your Skills</h2>
          <Button variant="outline" size="sm" onClick={() => window.location.href = "/settings"}>
            Manage Skills
          </Button>
        </div>

        {dashboardData?.userSkills && dashboardData.userSkills.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dashboardData.userSkills.map((userSkill) => (
              <SkillCard
                key={userSkill.id}
                skill={userSkill.skill}
                userSkill={userSkill}
                onPractice={() => handlePracticeSkill(userSkill.skill)}
                showProgress
                todayPractices={userSkill.todayCompleted}
                todayTarget={userSkill.targetPracticesPerDay}
              />
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-12 text-center">
              <Target className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No skills selected</h3>
              <p className="text-muted-foreground mb-4">
                Choose skills you want to practice to get started
              </p>
              <Button onClick={() => window.location.href = "/onboarding"}>
                Select Skills
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {dashboardData?.recentAchievements && dashboardData.recentAchievements.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">Recent Achievements</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {dashboardData.recentAchievements.map((achievement) => (
              <AchievementTile key={achievement.id} achievement={achievement} />
            ))}
          </div>
        </div>
      )}

      <Dialog open={!!selectedSkill} onOpenChange={() => setSelectedSkill(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Practice {selectedSkill?.name}
            </DialogTitle>
            <DialogDescription>
              Choose a micro-practice to complete
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[50vh] pr-4">
            {loadingPractices ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : skillPractices?.practices && skillPractices.practices.length > 0 ? (
              <div className="space-y-3">
                {skillPractices.practices.map((practice) => (
                  <PracticeCard
                    key={practice.id}
                    practice={practice}
                    onStart={() => handleStartPractice(practice)}
                    isCompleted={practice.isCompleted}
                    compact
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No practices available for this skill yet.
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <Dialog open={!!activePractice} onOpenChange={handleClosePracticeDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{activePractice?.name}</DialogTitle>
            <DialogDescription>
              Follow the instructions below to complete this practice
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="p-4 bg-muted rounded-md">
              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                {activePractice?.instructions}
              </p>
            </div>
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>Estimated time: {activePractice?.estimatedMinutes} minutes</span>
              <span>+{activePractice?.xpReward} XP</span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="journal-entry" className="text-sm font-medium">
                Journal Entry (optional)
              </Label>
              <Textarea
                id="journal-entry"
                placeholder="Reflect on your practice... What did you learn? How did it feel?"
                value={journalEntry}
                onChange={(e) => setJournalEntry(e.target.value)}
                className="min-h-[80px] resize-none"
                data-testid="input-journal-entry"
              />
            </div>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleClosePracticeDialog}
              >
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleCompletePractice}
                disabled={completePracticeMutation.isPending}
                data-testid="button-complete-practice"
              >
                {completePracticeMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Completing...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Mark Complete
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showCelebration} onOpenChange={() => setShowCelebration(false)}>
        <DialogContent className="max-w-sm text-center">
          <div className="py-6 space-y-4">
            <div className="inline-flex p-4 rounded-full bg-green-100 dark:bg-green-900/30 mx-auto">
              <PartyPopper className="h-12 w-12 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">Practice Complete!</h3>
              <p className="text-muted-foreground">
                Great job! You earned {earnedXP} XP
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500" />
              <span className="text-lg font-bold text-amber-500">+{earnedXP} XP</span>
            </div>
            <Button
              className="w-full"
              onClick={() => {
                setShowCelebration(false);
                setSelectedSkill(null);
              }}
              data-testid="button-continue-practicing"
            >
              Continue
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
