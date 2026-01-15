import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/stat-card";
import { DashboardSkeleton } from "@/components/loading-skeleton";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Users, Lightbulb, Target, TrendingUp, Activity, BarChart3, Trophy, Flame } from "lucide-react";

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalSkills: number;
  totalPractices: number;
  practicesCompletedToday: number;
  newUsersThisWeek: number;
}

interface SkillStat {
  skillId: string;
  skillName: string;
  totalCompletions: number;
  uniqueUsers: number;
}

interface PracticeStat {
  practiceId: string;
  practiceName: string;
  skillName: string;
  totalCompletions: number;
}

interface TopUser {
  userId: string;
  userName: string;
  email: string;
  totalCompletions: number;
  currentStreak: number;
  totalXp: number;
  level: number;
}

interface Analytics {
  skillStats: SkillStat[];
  practiceStats: PracticeStat[];
  topUsers: TopUser[];
}

export default function AdminDashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const { data: analytics, isLoading: analyticsLoading } = useQuery<Analytics>({
    queryKey: ["/api/admin/analytics"],
  });

  if (statsLoading) {
    return (
      <div className="p-6">
        <DashboardSkeleton />
      </div>
    );
  }

  const maxSkillCompletions = analytics?.skillStats?.[0]?.totalCompletions || 1;
  const maxPracticeCompletions = analytics?.practiceStats?.[0]?.totalCompletions || 1;

  return (
    <div className="p-6 space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="text-admin-title">Admin Dashboard</h1>
        <p className="text-muted-foreground mt-1">
          Overview of your EQ-T platform
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Users"
          value={stats?.totalUsers || 0}
          icon={Users}
          description={`${stats?.activeUsers || 0} active`}
        />
        <StatCard
          title="Skills"
          value={stats?.totalSkills || 0}
          icon={Lightbulb}
        />
        <StatCard
          title="Practices"
          value={stats?.totalPractices || 0}
          icon={Target}
        />
        <StatCard
          title="Today's Completions"
          value={stats?.practicesCompletedToday || 0}
          icon={Activity}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5" />
              Skill Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 bg-muted/50 rounded-md animate-pulse" />
                ))}
              </div>
            ) : !analytics?.skillStats?.length ? (
              <p className="text-muted-foreground text-sm">No usage data yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.skillStats.slice(0, 8).map((skill) => (
                  <div key={skill.skillId} className="space-y-1" data-testid={`stat-skill-${skill.skillId}`}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium truncate">{skill.skillName}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="secondary" className="text-xs">
                          {skill.uniqueUsers} users
                        </Badge>
                        <span className="text-muted-foreground w-12 text-right">
                          {skill.totalCompletions}
                        </span>
                      </div>
                    </div>
                    <Progress 
                      value={(skill.totalCompletions / maxSkillCompletions) * 100} 
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Top Practices
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-12 bg-muted/50 rounded-md animate-pulse" />
                ))}
              </div>
            ) : !analytics?.practiceStats?.length ? (
              <p className="text-muted-foreground text-sm">No usage data yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.practiceStats.slice(0, 8).map((practice, index) => (
                  <div key={practice.practiceId} className="space-y-1" data-testid={`stat-practice-${practice.practiceId}`}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-muted-foreground w-5">{index + 1}.</span>
                        <span className="font-medium truncate">{practice.practiceName}</span>
                      </div>
                      <span className="text-muted-foreground flex-shrink-0">
                        {practice.totalCompletions}
                      </span>
                    </div>
                    <Progress 
                      value={(practice.totalCompletions / maxPracticeCompletions) * 100} 
                      className="h-2"
                    />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-5 w-5" />
              Most Active Users
            </CardTitle>
          </CardHeader>
          <CardContent>
            {analyticsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 bg-muted/50 rounded-md animate-pulse" />
                ))}
              </div>
            ) : !analytics?.topUsers?.length ? (
              <p className="text-muted-foreground text-sm">No user activity yet</p>
            ) : (
              <div className="space-y-3">
                {analytics.topUsers.map((user, index) => (
                  <div 
                    key={user.userId} 
                    className="flex items-center justify-between gap-3 p-3 bg-muted/50 rounded-md"
                    data-testid={`stat-user-${user.userId}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                        {index + 1}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium truncate">{user.userName}</p>
                        <p className="text-sm text-muted-foreground truncate">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="flex items-center gap-1 text-orange-500">
                        <Flame className="h-4 w-4" />
                        <span className="text-sm font-medium">{user.currentStreak}</span>
                      </div>
                      <Badge variant="outline">
                        Lvl {user.level}
                      </Badge>
                      <span className="text-sm font-semibold w-10 text-right">
                        {user.totalCompletions}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 p-3 bg-muted/50 rounded-md">
                <span className="text-sm">New users this week</span>
                <span className="font-semibold">{stats?.newUsersThisWeek || 0}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-3 bg-muted/50 rounded-md">
                <span className="text-sm">Active users</span>
                <span className="font-semibold">{stats?.activeUsers || 0}</span>
              </div>
              <div className="flex items-center justify-between gap-2 p-3 bg-muted/50 rounded-md">
                <span className="text-sm">Practices completed today</span>
                <span className="font-semibold">{stats?.practicesCompletedToday || 0}</span>
              </div>
            </div>
          </CardContent>
          <CardHeader className="pt-0">
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href="/admin/skills"
              className="block p-3 bg-muted/50 rounded-md hover-elevate transition-colors"
              data-testid="link-manage-skills"
            >
              <span className="font-medium">Manage Skills</span>
              <p className="text-sm text-muted-foreground mt-0.5">
                Add, edit, or remove EQ skills
              </p>
            </a>
            <a
              href="/admin/practices"
              className="block p-3 bg-muted/50 rounded-md hover-elevate transition-colors"
              data-testid="link-manage-practices"
            >
              <span className="font-medium">Manage Practices</span>
              <p className="text-sm text-muted-foreground mt-0.5">
                Create micro-practices for each skill
              </p>
            </a>
            <a
              href="/admin/users"
              className="block p-3 bg-muted/50 rounded-md hover-elevate transition-colors"
              data-testid="link-manage-users"
            >
              <span className="font-medium">Manage Users</span>
              <p className="text-sm text-muted-foreground mt-0.5">
                View and manage user accounts
              </p>
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
