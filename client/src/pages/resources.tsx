import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Video, BookOpen, FileText, ExternalLink, Library, Filter } from "lucide-react";
import type { Resource, Skill } from "@shared/schema";

type ResourceWithSkill = Resource & { skill: Skill };

interface ResourcesResponse {
  resources: ResourceWithSkill[];
  skill?: Skill;
}

const resourceTypeIcons = {
  video: Video,
  book: BookOpen,
  article: FileText,
};

const resourceTypeLabels = {
  video: "Video",
  book: "Book",
  article: "Article",
};

const resourceTypeColors = {
  video: "bg-red-500/10 text-red-600 dark:text-red-400",
  book: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  article: "bg-green-500/10 text-green-600 dark:text-green-400",
};

function ResourceCard({ resource }: { resource: ResourceWithSkill }) {
  const TypeIcon = resourceTypeIcons[resource.type];

  return (
    <Card className="hover-elevate" data-testid={`card-resource-${resource.id}`}>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className={`p-3 rounded-md ${resourceTypeColors[resource.type]}`}>
            <TypeIcon className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold leading-tight">{resource.title}</h3>
              <Badge variant="outline" className="shrink-0">
                {resourceTypeLabels[resource.type]}
              </Badge>
            </div>
            {resource.description && (
              <p className="text-sm text-muted-foreground line-clamp-2">
                {resource.description}
              </p>
            )}
            <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
              <div className="flex items-center gap-2">
                <Badge variant="secondary">{resource.skill?.name}</Badge>
                {resource.author && (
                  <span className="text-xs text-muted-foreground">
                    by {resource.author}
                  </span>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                asChild
                data-testid={`button-open-resource-${resource.id}`}
              >
                <a href={resource.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Open
                </a>
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ResourceSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <Skeleton className="h-11 w-11 rounded-md" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-8 w-20" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ResourcesPage() {
  const [selectedSkillId, setSelectedSkillId] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ["/api/skills"],
  });

  const { data, isLoading } = useQuery<ResourcesResponse>({
    queryKey: ["/api/resources", selectedSkillId !== "all" ? selectedSkillId : null],
  });

  const resources = data?.resources || [];

  const filteredResources = resources.filter((resource) => {
    if (selectedSkillId !== "all" && resource.skillId !== selectedSkillId) return false;
    if (selectedType !== "all" && resource.type !== selectedType) return false;
    return true;
  });

  const groupedResources = filteredResources.reduce((acc, resource) => {
    const skillName = resource.skill?.name || "Other";
    if (!acc[skillName]) acc[skillName] = [];
    acc[skillName].push(resource);
    return acc;
  }, {} as Record<string, ResourceWithSkill[]>);

  const resourceCounts = {
    video: resources.filter((r) => r.type === "video").length,
    book: resources.filter((r) => r.type === "book").length,
    article: resources.filter((r) => r.type === "article").length,
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-primary/10">
            <Library className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Learning Resources</h1>
            <p className="text-muted-foreground">
              Videos, books, and articles to deepen your EQ skills
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-2 rounded-md ${resourceTypeColors.video}`}>
              <Video className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{resourceCounts.video}</p>
              <p className="text-sm text-muted-foreground">Videos</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-2 rounded-md ${resourceTypeColors.book}`}>
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{resourceCounts.book}</p>
              <p className="text-sm text-muted-foreground">Books</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`p-2 rounded-md ${resourceTypeColors.article}`}>
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-2xl font-bold">{resourceCounts.article}</p>
              <p className="text-sm text-muted-foreground">Articles</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Browse Resources
            </CardTitle>
            <div className="flex items-center gap-3">
              <Select value={selectedSkillId} onValueChange={setSelectedSkillId}>
                <SelectTrigger className="w-[180px]" data-testid="select-filter-skill">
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
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-[150px]" data-testid="select-filter-type">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="video">Videos</SelectItem>
                  <SelectItem value="book">Books</SelectItem>
                  <SelectItem value="article">Articles</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <ResourceSkeleton key={i} />
              ))}
            </div>
          ) : filteredResources.length > 0 ? (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-6">
                {Object.entries(groupedResources).map(([skillName, skillResources]) => (
                  <div key={skillName} className="space-y-3">
                    <h3 className="font-semibold text-lg border-b pb-2">{skillName}</h3>
                    <div className="space-y-3">
                      {skillResources.map((resource) => (
                        <ResourceCard key={resource.id} resource={resource} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Library className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No resources found</p>
              <p className="text-sm">Try adjusting your filters or check back later</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
