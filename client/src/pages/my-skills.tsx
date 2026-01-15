import { useState, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SkillCard } from "@/components/skill-card";
import { SkillCardSkeleton } from "@/components/loading-skeleton";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Lightbulb, Save } from "lucide-react";
import type { Skill, UserSkill } from "@shared/schema";

export default function MySkillsPage() {
  const { toast } = useToast();
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);

  const { data: allSkills, isLoading: loadingSkills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const { data: userSkills, isLoading: loadingUserSkills } = useQuery<(UserSkill & { skill: Skill })[]>({
    queryKey: ["/api/user/skills"],
  });

  useEffect(() => {
    if (userSkills) {
      setSelectedSkills(userSkills.map((us) => us.skillId));
    }
  }, [userSkills]);

  const updateSkillsMutation = useMutation({
    mutationFn: async (skillIds: string[]) => {
      const response = await apiRequest("POST", "/api/user/skills", { skillIds });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/skills"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/dashboard"] });
      toast({ title: "Skills updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update skills", description: error.message, variant: "destructive" });
    },
  });

  const toggleSkill = (skillId: string) => {
    setSelectedSkills((prev) =>
      prev.includes(skillId)
        ? prev.filter((id) => id !== skillId)
        : [...prev, skillId]
    );
  };

  const handleSaveSkills = () => {
    updateSkillsMutation.mutate(selectedSkills);
  };

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">My Skills</h1>
        <p className="text-muted-foreground mt-1">
          Select the skills you want to practice
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5" />
            Available Skills
          </CardTitle>
          <CardDescription>Choose the skills you want to focus on</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loadingSkills || loadingUserSkills ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkillCardSkeleton key={i} />
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allSkills?.map((skill) => (
                  <SkillCard
                    key={skill.id}
                    skill={skill}
                    onSelect={() => toggleSkill(skill.id)}
                    isSelected={selectedSkills.includes(skill.id)}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between gap-4 pt-4 flex-wrap">
                <p className="text-sm text-muted-foreground">
                  {selectedSkills.length} skill{selectedSkills.length !== 1 ? "s" : ""} selected
                </p>
                <Button
                  onClick={handleSaveSkills}
                  disabled={updateSkillsMutation.isPending}
                  data-testid="button-save-skills"
                >
                  {updateSkillsMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  Save Skills
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
