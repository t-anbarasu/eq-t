import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { SkillCard } from "@/components/skill-card";
import { SkillCardSkeleton } from "@/components/loading-skeleton";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import type { Skill } from "@shared/schema";

export default function OnboardingPage() {
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const { data: skills, isLoading } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const saveSkillsMutation = useMutation({
    mutationFn: async (skillIds: string[]) => {
      const response = await apiRequest("POST", "/api/user/skills", { skillIds });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/skills"] });
      toast({
        title: "Skills selected!",
        description: "Your practice journey begins now.",
      });
      setLocation("/dashboard");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to save skills",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  const handleContinue = () => {
    if (selectedSkills.length === 0) {
      toast({
        title: "Select at least one skill",
        description: "Choose the skills you want to practice.",
        variant: "destructive",
      });
      return;
    }
    saveSkillsMutation.mutate(selectedSkills);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Welcome, {user?.name}!
          </div>
          <h1 className="text-4xl font-bold mb-4">Choose your skills</h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Select the emotional intelligence skills you want to develop. You can always add or remove skills later.
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkillCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {skills?.map((skill) => (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  onSelect={() => toggleSkill(skill.id)}
                  isSelected={selectedSkills.includes(skill.id)}
                />
              ))}
            </div>

            <div className="flex flex-col items-center gap-4">
              <p className="text-sm text-muted-foreground">
                {selectedSkills.length} skill{selectedSkills.length !== 1 ? "s" : ""} selected
              </p>
              <Button
                size="lg"
                onClick={handleContinue}
                disabled={saveSkillsMutation.isPending || selectedSkills.length === 0}
                className="min-w-[200px]"
                data-testid="button-continue"
              >
                {saveSkillsMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
