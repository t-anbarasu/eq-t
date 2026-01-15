import { db } from "../server/db";
import { resources, skills } from "../shared/schema";
import { eq } from "drizzle-orm";
import * as fs from "fs";

interface CSVRow {
  skill: string;
  author: string;
  title: string;
  type: string;
  description: string;
}

async function importResources() {
  const csvContent = fs.readFileSync("attached_assets/skill_resources_extracted_1767282575350.csv", "utf-8");
  const lines = csvContent.split("\n").slice(1); // Skip header
  
  // Get all skills from database
  const allSkills = await db.select().from(skills);
  
  // Create skill name to ID mapping (case-insensitive, handle variations)
  const skillMap: Record<string, string> = {};
  for (const skill of allSkills) {
    skillMap[skill.name.toLowerCase()] = skill.id;
  }
  
  // Manual mappings for CSV skill names to database skill names
  const skillNameMap: Record<string, string> = {
    "achievement drive": "Achievement Drive",
    "conflict & collaboration": "Conflict and Collaboration",
    "creativity": "Creativity",
    "empathy": "Empathy",
    "exercise": "Exercise",
    "high-impact communication": "High-Impact Communication",
    "motivation": "Motivation",
    "relationship management": "Relationship Management",
    "self-awareness": "Self-Awareness",
    "self-management": "Self-Management",
    "sleep": "Sleep",
    "social awarenes1s": "Social-Awareness", // Fix typo in CSV
    "trust": "Trust",
  };
  
  // Map resource types from CSV to valid enum values
  function mapResourceType(csvType: string): "book" | "article" | "video" | null {
    const t = csvType.toLowerCase().trim();
    if (t === "book") return "book";
    if (t === "article") return "article";
    if (t === "podcast" || t === "talk/speech" || t === "interview") return "video";
    if (t === "web resource" || t === "guide" || t === "report" || t === "letters") return "article";
    if (t === "resource") return null; // Skip generic "resource" types
    return null;
  }
  
  // Parse CSV with proper handling of quoted fields
  function parseCSVLine(line: string): string[] {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === "," && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result;
  }
  
  // Track unique resources to avoid duplicates
  const seen = new Set<string>();
  const toInsert: Array<{
    skillId: string;
    title: string;
    description: string | null;
    url: string;
    type: "book" | "article" | "video";
    author: string | null;
    isActive: boolean;
    order: number;
  }> = [];
  
  let skipped = 0;
  let order = 1;
  
  for (const line of lines) {
    if (!line.trim()) continue;
    
    const fields = parseCSVLine(line);
    if (fields.length < 5) continue;
    
    const [csvSkill, author, title, type, description] = fields;
    
    // Skip entries with empty title or author
    if (!title || title.trim() === "" || title.includes("(2001)") || title.includes("(2013)")) {
      skipped++;
      continue;
    }
    
    // Map skill name
    const mappedSkillName = skillNameMap[csvSkill.toLowerCase()];
    if (!mappedSkillName) {
      console.log(`Unknown skill: ${csvSkill}`);
      skipped++;
      continue;
    }
    
    const skillId = skillMap[mappedSkillName.toLowerCase()];
    if (!skillId) {
      console.log(`Skill not found in DB: ${mappedSkillName}`);
      skipped++;
      continue;
    }
    
    // Map resource type
    const resourceType = mapResourceType(type);
    if (!resourceType) {
      skipped++;
      continue;
    }
    
    // Create a unique key to avoid duplicates (title + skill + author)
    const key = `${title.toLowerCase()}-${skillId}-${author?.toLowerCase() || ""}`;
    if (seen.has(key)) {
      skipped++;
      continue;
    }
    seen.add(key);
    
    // Generate a placeholder URL based on type and title
    const urlSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    let url: string;
    if (resourceType === "book") {
      url = `https://www.amazon.com/s?k=${encodeURIComponent(title + " " + (author || ""))}`;
    } else if (resourceType === "video") {
      url = `https://www.youtube.com/results?search_query=${encodeURIComponent(title + " " + (author || ""))}`;
    } else {
      url = `https://scholar.google.com/scholar?q=${encodeURIComponent(title)}`;
    }
    
    // Clean up description - extract year if present, otherwise use as-is
    let cleanDescription = description || "";
    if (cleanDescription.includes("Year:")) {
      const yearMatch = cleanDescription.match(/Year:\s*(\d{4})/);
      if (yearMatch) {
        cleanDescription = `Published ${yearMatch[1]}`;
      }
    }
    
    toInsert.push({
      skillId,
      title: title.trim(),
      description: cleanDescription || null,
      url,
      type: resourceType,
      author: author?.trim() || null,
      isActive: true,
      order: order++,
    });
  }
  
  console.log(`Prepared ${toInsert.length} resources to insert, skipped ${skipped}`);
  
  // Insert in batches
  const batchSize = 20;
  let inserted = 0;
  
  for (let i = 0; i < toInsert.length; i += batchSize) {
    const batch = toInsert.slice(i, i + batchSize);
    await db.insert(resources).values(batch);
    inserted += batch.length;
    console.log(`Inserted ${inserted}/${toInsert.length}`);
  }
  
  console.log("Import complete!");
}

importResources()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error:", err);
    process.exit(1);
  });
