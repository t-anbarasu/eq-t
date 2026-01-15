import { db } from "../server/db";
import { users, skills, microPractices, practiceSkills, resources, achievements, nudges } from "../shared/schema";
import bcrypt from "bcrypt";
import * as fs from "fs";

interface SeedData {
  users: Array<{ id: string; email: string; name: string; role: string; password: string }>;
  skills: Array<any>;
  practices: Array<any>;
  practiceSkills: Array<any>;
  resources: Array<any>;
  achievements: Array<any>;
  nudges: Array<any>;
}

async function seedProduction() {
  console.log("Starting production database seed...\n");

  // Load seed data
  const seedDataPath = "./scripts/seed-data.json";
  if (!fs.existsSync(seedDataPath)) {
    console.error("Seed data file not found. Run 'npx tsx scripts/export-seed-data.ts' first.");
    process.exit(1);
  }

  const seedData: SeedData = JSON.parse(fs.readFileSync(seedDataPath, "utf-8"));

  // Check if data already exists
  const existingUsers = await db.select().from(users);
  if (existingUsers.length > 0) {
    console.log("WARNING: Database already has users.");
    console.log("Existing users:", existingUsers.map(u => u.email).join(", "));
    console.log("\nTo prevent data corruption, this seed will skip existing tables.");
    console.log("If you want a fresh seed, clear the database first.\n");
  }

  // 1. SEED USERS
  const existingEmails = existingUsers.map(u => u.email);
  const newUsers = seedData.users.filter(u => !existingEmails.includes(u.email));
  
  if (newUsers.length > 0) {
    console.log(`Seeding ${newUsers.length} users...`);
    for (const user of newUsers) {
      const hashedPassword = await bcrypt.hash(user.password, 10);
      await db.insert(users).values({
        id: user.id,
        email: user.email,
        name: user.name,
        password: hashedPassword,
        role: user.role as "admin" | "user",
        xp: 0,
        level: 1,
        currentStreak: 0,
        longestStreak: 0,
        isActive: true,
      });
      console.log(`  - Created user: ${user.email} (${user.role})`);
    }
  } else {
    console.log("Users already exist, skipping...");
  }

  // 2. SEED SKILLS
  const existingSkills = await db.select().from(skills);
  if (existingSkills.length === 0) {
    console.log(`\nSeeding ${seedData.skills.length} skills...`);
    await db.insert(skills).values(seedData.skills);
    console.log(`  - Inserted ${seedData.skills.length} skills`);
  } else {
    console.log(`\nSkills already exist (${existingSkills.length}), skipping...`);
  }

  // 3. SEED MICRO PRACTICES
  const existingPractices = await db.select().from(microPractices);
  if (existingPractices.length === 0) {
    console.log(`\nSeeding ${seedData.practices.length} micro practices...`);
    // Insert in batches to avoid issues
    const batchSize = 20;
    for (let i = 0; i < seedData.practices.length; i += batchSize) {
      const batch = seedData.practices.slice(i, i + batchSize);
      await db.insert(microPractices).values(batch);
    }
    console.log(`  - Inserted ${seedData.practices.length} micro practices`);
  } else {
    console.log(`\nMicro practices already exist (${existingPractices.length}), skipping...`);
  }

  // 4. SEED PRACTICE-SKILL RELATIONSHIPS
  const existingPracticeSkills = await db.select().from(practiceSkills);
  if (existingPracticeSkills.length === 0) {
    console.log(`\nSeeding ${seedData.practiceSkills.length} practice-skill relationships...`);
    const batchSize = 20;
    for (let i = 0; i < seedData.practiceSkills.length; i += batchSize) {
      const batch = seedData.practiceSkills.slice(i, i + batchSize);
      await db.insert(practiceSkills).values(batch);
    }
    console.log(`  - Inserted ${seedData.practiceSkills.length} practice-skill relationships`);
  } else {
    console.log(`\nPractice-skill relationships already exist (${existingPracticeSkills.length}), skipping...`);
  }

  // 5. SEED RESOURCES
  const existingResources = await db.select().from(resources);
  if (existingResources.length === 0) {
    console.log(`\nSeeding ${seedData.resources.length} resources...`);
    const batchSize = 20;
    for (let i = 0; i < seedData.resources.length; i += batchSize) {
      const batch = seedData.resources.slice(i, i + batchSize);
      await db.insert(resources).values(batch);
    }
    console.log(`  - Inserted ${seedData.resources.length} resources`);
  } else {
    console.log(`\nResources already exist (${existingResources.length}), skipping...`);
  }

  // 6. SEED ACHIEVEMENTS
  const existingAchievements = await db.select().from(achievements);
  if (existingAchievements.length === 0 && seedData.achievements.length > 0) {
    console.log(`\nSeeding ${seedData.achievements.length} achievements...`);
    await db.insert(achievements).values(seedData.achievements);
    console.log(`  - Inserted ${seedData.achievements.length} achievements`);
  } else if (existingAchievements.length > 0) {
    console.log(`\nAchievements already exist (${existingAchievements.length}), skipping...`);
  }

  // 7. SEED NUDGES
  if (seedData.nudges.length > 0) {
    const existingNudges = await db.select().from(nudges);
    if (existingNudges.length === 0) {
      console.log(`\nSeeding ${seedData.nudges.length} nudges...`);
      await db.insert(nudges).values(seedData.nudges);
      console.log(`  - Inserted ${seedData.nudges.length} nudges`);
    } else {
      console.log(`\nNudges already exist (${existingNudges.length}), skipping...`);
    }
  }

  console.log("\n=== Production Seed Complete ===");
  console.log("\nLogin credentials:");
  console.log("  Admin: eqt.mgmt@gmail.com / eqtadm2025");
  console.log("  User:  t.anbarasu@gmail.com / eqtuser2025");
  console.log("\nNote: After first login, users should change their passwords.");
}

seedProduction()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  });
