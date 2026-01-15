import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useMutation } from "@tanstack/react-query";
import { insertNudgeSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
import { Plus, Pencil, Trash2, Loader2, Bell, Clock, Flame, Trophy, AlertCircle } from "lucide-react";
import type { Nudge, Skill, InsertNudge } from "@shared/schema";
import type { z } from "zod";

type NudgeWithSkill = Nudge & { skill?: Skill };
type NudgeFormData = z.infer<typeof insertNudgeSchema>;

const triggerTypeIcons = {
  time_based: Clock,
  streak_reminder: Flame,
  inactivity: AlertCircle,
  achievement: Trophy,
};

const triggerTypeLabels = {
  time_based: "Time Based",
  streak_reminder: "Streak Reminder",
  inactivity: "Inactivity",
  achievement: "Achievement",
};

export default function AdminNudgesPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingNudge, setEditingNudge] = useState<NudgeWithSkill | null>(null);
  const [nudgeToDelete, setNudgeToDelete] = useState<Nudge | null>(null);

  const { data: nudges, isLoading } = useQuery<NudgeWithSkill[]>({
    queryKey: ["/api/admin/nudges"],
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/admin/skills"],
  });

  const form = useForm<NudgeFormData>({
    resolver: zodResolver(insertNudgeSchema),
    defaultValues: {
      skillId: null,
      title: "",
      message: "",
      triggerType: "time_based",
      triggerValue: "",
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: NudgeFormData) => {
      const response = await apiRequest("POST", "/api/admin/nudges", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/nudges"] });
      toast({ title: "Nudge created successfully" });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to create nudge", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: NudgeFormData }) => {
      const response = await apiRequest("PATCH", `/api/admin/nudges/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/nudges"] });
      toast({ title: "Nudge updated successfully" });
      handleCloseDialog();
    },
    onError: (error: Error) => {
      toast({ title: "Failed to update nudge", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/admin/nudges/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/nudges"] });
      toast({ title: "Nudge deleted successfully" });
      setNudgeToDelete(null);
    },
    onError: (error: Error) => {
      toast({ title: "Failed to delete nudge", description: error.message, variant: "destructive" });
    },
  });

  const handleOpenDialog = (nudge?: NudgeWithSkill) => {
    if (nudge) {
      setEditingNudge(nudge);
      form.reset({
        skillId: nudge.skillId,
        title: nudge.title,
        message: nudge.message,
        triggerType: nudge.triggerType,
        triggerValue: nudge.triggerValue || "",
        isActive: nudge.isActive,
      });
    } else {
      setEditingNudge(null);
      form.reset({
        skillId: null,
        title: "",
        message: "",
        triggerType: "time_based",
        triggerValue: "",
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setEditingNudge(null);
    form.reset();
  };

  const onSubmit = (data: NudgeFormData) => {
    if (editingNudge) {
      updateMutation.mutate({ id: editingNudge.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Nudges</h1>
          <p className="text-muted-foreground mt-1">
            Configure reminders and notifications for users
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()} data-testid="button-add-nudge">
          <Plus className="h-4 w-4 mr-2" />
          Add Nudge
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nudge</TableHead>
                <TableHead>Trigger</TableHead>
                <TableHead>Skill</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRowSkeleton key={i} columns={5} />
                ))
              ) : nudges && nudges.length > 0 ? (
                nudges.map((nudge) => {
                  const TriggerIcon = triggerTypeIcons[nudge.triggerType];
                  return (
                    <TableRow key={nudge.id} data-testid={`row-nudge-${nudge.id}`}>
                      <TableCell>
                        <div className="flex items-start gap-3">
                          <div className="p-2 rounded-md bg-primary/10">
                            <Bell className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">{nudge.title}</p>
                            <p className="text-sm text-muted-foreground line-clamp-1">
                              {nudge.message}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <TriggerIcon className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm">{triggerTypeLabels[nudge.triggerType]}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {nudge.skill ? (
                          <Badge variant="outline">{nudge.skill.name}</Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">All skills</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={nudge.isActive ? "secondary" : "outline"}>
                          {nudge.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenDialog(nudge)}
                            data-testid={`button-edit-nudge-${nudge.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setNudgeToDelete(nudge)}
                            data-testid={`button-delete-nudge-${nudge.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No nudges yet. Click "Add Nudge" to create one.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isDialogOpen} onOpenChange={handleCloseDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingNudge ? "Edit Nudge" : "Add Nudge"}</DialogTitle>
            <DialogDescription>
              {editingNudge ? "Update the nudge details" : "Create a new reminder for users"}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Nudge title" data-testid="input-nudge-title" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="message"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Message</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Notification message" data-testid="input-nudge-message" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="triggerType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trigger Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-nudge-trigger">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="time_based">Time Based</SelectItem>
                          <SelectItem value="streak_reminder">Streak Reminder</SelectItem>
                          <SelectItem value="inactivity">Inactivity</SelectItem>
                          <SelectItem value="achievement">Achievement</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="skillId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Skill (optional)</FormLabel>
                      <Select onValueChange={(v) => field.onChange(v === "none" ? null : v)} defaultValue={field.value || "none"}>
                        <FormControl>
                          <SelectTrigger data-testid="select-nudge-skill">
                            <SelectValue placeholder="All skills" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">All skills</SelectItem>
                          {skills?.map((skill) => (
                            <SelectItem key={skill.id} value={skill.id}>
                              {skill.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="triggerValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trigger Value (optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., 9:00 AM or 3 days" data-testid="input-nudge-trigger-value" {...field} value={field.value || ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={handleCloseDialog}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  data-testid="button-save-nudge"
                >
                  {(createMutation.isPending || updateMutation.isPending) ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : editingNudge ? (
                    "Save Changes"
                  ) : (
                    "Create Nudge"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!nudgeToDelete} onOpenChange={() => setNudgeToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete nudge?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{nudgeToDelete?.title}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => nudgeToDelete && deleteMutation.mutate(nudgeToDelete.id)}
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
