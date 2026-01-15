import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { insertMicroPracticeSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { TableRowSkeleton } from "@/components/loading-skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Loader2, Clock, Sparkles } from "lucide-react";
import type { MicroPractice, Skill, MicroPracticeWithSkills } from "@shared/schema";
import { z } from "zod";

const practiceFormSchema = insertMicroPracticeSchema.extend({
  skillIds: z.array(z.string()).min(1, "At least one skill must be selected"),
});

type PracticeFormData = z.infer<typeof practiceFormSchema>;

export default function AdminPracticesPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPractice, setEditingPractice] = useState<MicroPracticeWithSkills | null>(null);
  const [practiceToDelete, setPracticeToDelete] = useState<MicroPractice | null>(null);
  const [skillFilter, setSkillFilter] = useState<string>("all");

  const { data: practices, isLoading } = useQuery<MicroPracticeWithSkills[]>({
    queryKey: ["/api/admin/practices"],
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/admin/skills"],
  });

  const form = useForm<PracticeFormData>({
    resolver: zodResolver(practiceFormSchema),
    defaultValues: {
      name: "",
      description: "",
      instructions: "",
      estimatedMinutes: 2,
      difficulty: "beginner",
      xpReward: 10,
      isActive: true,
      order: 0,
      skillIds: [],
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: PracticeFormData) => {
      const response = await apiRequest("POST", "/api/admin/practices", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/practices"] });
      toast({ title: "Micro-practice created successfully" });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create micro-practice", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: PracticeFormData }) => {
      const response = await apiRequest("PATCH", `/api/admin/practices/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/practices"] });
      toast({ title: "Micro-practice updated successfully" });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update micro-practice", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/admin/practices/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/practices"] });
      toast({ title: "Micro-practice deleted successfully" });
      setPracticeToDelete(null);
    },
    onError: (error: Error) => {
      toast({ title: "Failed to delete micro-practice", description: error.message, variant: "destructive" });
    },
  });

  const handleOpenDialog = (practice?: MicroPracticeWithSkills) => {
    if (practice) {
      setEditingPractice(practice);
      form.reset({
        name: practice.name,
        description: practice.description,
        instructions: practice.instructions,
        estimatedMinutes: practice.estimatedMinutes,
        difficulty: practice.difficulty,
        xpReward: practice.xpReward,
        isActive: practice.isActive,
        order: practice.order,
        skillIds: practice.skills?.map(s => s.id) || [],
      });
    } else {
      setEditingPractice(null);
      form.reset({
        name: "",
        description: "",
        instructions: "",
        estimatedMinutes: 2,
        difficulty: "beginner",
        xpReward: 10,
        isActive: true,
        order: practices?.length || 0,
        skillIds: [],
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingPractice(null);
    form.reset();
  };

  const onSubmit = (data: PracticeFormData) => {
    if (editingPractice) {
      updateMutation.mutate({ id: editingPractice.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const filteredPractices = practices?.filter(
    (p) => skillFilter === "all" || p.skills?.some(s => s.id === skillFilter)
  );

  const difficultyColors = {
    beginner: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    intermediate: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
    advanced: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Micro-practices</h1>
          <p className="text-muted-foreground mt-1">
            Manage micro-practices and assign them to skills
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} data-testid="button-add-practice">
          <Plus className="h-4 w-4 mr-2" />
          Add Micro-practice
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <Select value={skillFilter} onValueChange={setSkillFilter}>
          <SelectTrigger className="w-[200px]" data-testid="select-skill-filter">
            <SelectValue placeholder="Filter by skill" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Skills</SelectItem>
            {skills?.map((skill) => (
              <SelectItem key={skill.id} value={skill.id}>
                {skill.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Badge variant="secondary">
          {filteredPractices?.length || 0} micro-practices
        </Badge>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Micro-practice</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>XP</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} columns={7} />
                ))
              ) : filteredPractices && filteredPractices.length > 0 ? (
                filteredPractices.map((practice) => (
                  <TableRow key={practice.id} data-testid={`row-practice-${practice.id}`}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{practice.name}</p>
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {practice.description}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {practice.skills?.map((skill) => (
                          <Badge key={skill.id} variant="outline" className="text-xs">
                            {skill.name}
                          </Badge>
                        ))}
                        {(!practice.skills || practice.skills.length === 0) && (
                          <span className="text-muted-foreground text-sm">No skills</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={difficultyColors[practice.difficulty]}>
                        {practice.difficulty}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Clock className="h-3 w-3" />
                        {practice.estimatedMinutes} min
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Sparkles className="h-3 w-3" />
                        {practice.xpReward}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={practice.isActive ? "secondary" : "outline"}>
                        {practice.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(practice)}
                          data-testid={`button-edit-practice-${practice.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setPracticeToDelete(practice)}
                          data-testid={`button-delete-practice-${practice.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No micro-practices yet. Click "Add Micro-practice" to create one.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingPractice ? "Edit Micro-practice" : "Add Micro-practice"}</DialogTitle>
            <DialogDescription>
              {editingPractice ? "Update the micro-practice details" : "Create a new micro-practice"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="skillIds"
                render={() => (
                  <FormItem>
                    <FormLabel>Skills (select one or more)</FormLabel>
                    <div className="grid grid-cols-2 gap-2 border rounded-md p-3">
                      {skills?.map((skill) => (
                        <FormField
                          key={skill.id}
                          control={form.control}
                          name="skillIds"
                          render={({ field }) => (
                            <FormItem className="flex items-center space-x-2 space-y-0">
                              <FormControl>
                                <Checkbox
                                  checked={field.value?.includes(skill.id)}
                                  onCheckedChange={(checked) => {
                                    const current = field.value || [];
                                    if (checked) {
                                      field.onChange([...current, skill.id]);
                                    } else {
                                      field.onChange(current.filter((id: string) => id !== skill.id));
                                    }
                                  }}
                                  data-testid={`checkbox-skill-${skill.id}`}
                                />
                              </FormControl>
                              <FormLabel className="text-sm font-normal cursor-pointer">
                                {skill.name}
                              </FormLabel>
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Micro-practice name" data-testid="input-practice-name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Brief description" data-testid="input-practice-description" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instructions</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Step-by-step instructions for the micro-practice"
                        className="min-h-[100px]"
                        data-testid="input-practice-instructions"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-3 gap-4">
                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-practice-difficulty">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="beginner">Beginner</SelectItem>
                          <SelectItem value="intermediate">Intermediate</SelectItem>
                          <SelectItem value="advanced">Advanced</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="estimatedMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Duration (min)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          max={60}
                          data-testid="input-practice-duration"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="xpReward"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>XP Reward</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={1}
                          data-testid="input-practice-xp"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={handleCloseDialog}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-practice"
                >
                  {(createMutation.isPending || updateMutation.isPending) ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : editingPractice ? (
                    "Save Changes"
                  ) : (
                    "Create Micro-practice"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!practiceToDelete} onOpenChange={() => setPracticeToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete micro-practice?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{practiceToDelete?.name}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => practiceToDelete && deleteMutation.mutate(practiceToDelete.id)}
              disabled={deleteMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
