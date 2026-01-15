import { db } from "../server/db";
import { users, skills, microPractices, practiceSkills, resources, achievements, nudges } from "../shared/schema";
import { eq, inArray } from "drizzle-orm";
import * as fs from "fs";

async function exportSeedData() {
  console.log("Exporting seed data from development database...");

  // 1. Export users (only specific users)
  const exportUsers = await db.select({
    id: users.id,
    email: users.email,
    name: users.name,
    role: users.role,
  }).from(users).where(
    inArray(users.email, ["eqt.mgmt@gmail.com", "t.anbarasu@gmail.com"])
  );
  console.log(`Found ${exportUsers.length} users to export`);

  // 2. Export all skills
  const exportSkills = await db.select().from(skills);
  console.log(`Found ${exportSkills.length} skills to export`);

  // 3. Export all micro practices
  const exportPractices = await db.select().from(microPractices);
  console.log(`Found ${exportPractices.length} micro practices to export`);

  // 4. Export practice-skill relationships
  const exportPracticeSkills = await db.select().from(practiceSkills);
  console.log(`Found ${exportPracticeSkills.length} practice-skill relationships to export`);

  // 5. Export all resources
  const exportResources = await db.select().from(resources);
  console.log(`Found ${exportResources.length} resources to export`);

  // 6. Export achievements
  const exportAchievements = await db.select().from(achievements);
  console.log(`Found ${exportAchievements.length} achievements to export`);

  // 7. Export nudges
  const exportNudges = await db.select().from(nudges);
  console.log(`Found ${exportNudges.length} nudges to export`);

  // Generate the seed data file
  const seedData = {
    users: exportUsers.map(u => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      password: u.email === "eqt.mgmt@gmail.com" ? "eqtadm2025" : "eqtuser2025",
    })),
    skills: exportSkills,
    practices: exportPractices,
    practiceSkills: exportPracticeSkills,
    resources: exportResources,
    achievements: exportAchievements,
    nudges: exportNudges,
  };

  // Write to JSON file
  fs.writeFileSync("scripts/seed-data.json", JSON.stringify(seedData, null, 2));
  console.log("\nExported seed data to scripts/seed-data.json");

  // Generate summary
  console.log("\n=== Export Summary ===");
  console.log(`Users: ${seedData.users.length}`);
  console.log(`Skills: ${seedData.skills.length}`);
  console.log(`Micro Practices: ${seedData.practices.length}`);
  console.log(`Practice-Skill Relations: ${seedData.practiceSkills.length}`);
  console.log(`Resources: ${seedData.resources.length}`);
  console.log(`Achievements: ${seedData.achievements.length}`);
  console.log(`Nudges: ${seedData.nudges.length}`);
}

exportSeedData()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Export error:", err);
    process.exit(1);
  });
