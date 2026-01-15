import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const userRoleEnum = pgEnum("user_role", ["admin", "user"]);
export const difficultyEnum = pgEnum("difficulty", ["beginner", "intermediate", "advanced"]);
export const nudgeTriggerEnum = pgEnum("nudge_trigger", ["time_based", "streak_reminder", "inactivity", "achievement"]);
export const resourceTypeEnum = pgEnum("resource_type", ["video", "book", "article"]);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum("role").notNull().default("user"),
  xp: integer("xp").notNull().default(0),
  level: integer("level").notNull().default(1),
  currentStreak: integer("current_streak").notNull().default(0),
  longestStreak: integer("longest_streak").notNull().default(0),
  lastActiveDate: text("last_active_date"),
  isActive: boolean("is_active").notNull().default(true),
  resetToken: text("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Skills table
export const skills = pgTable("skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  order: integer("order").notNull().default(0),
});

// Micro Practices table
export const microPractices = pgTable("micro_practices", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").notNull(),
  estimatedMinutes: integer("estimated_minutes").notNull().default(2),
  difficulty: difficultyEnum("difficulty").notNull().default("beginner"),
  xpReward: integer("xp_reward").notNull().default(10),
  isActive: boolean("is_active").notNull().default(true),
  order: integer("order").notNull().default(0),
});

// Practice Skills junction table (many-to-many relationship between practices and skills)
export const practiceSkills = pgTable("practice_skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  practiceId: varchar("practice_id").notNull().references(() => microPractices.id, { onDelete: "cascade" }),
  skillId: varchar("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
});

// Insert schema for practice skills
export const insertPracticeSkillSchema = createInsertSchema(practiceSkills).omit({
  id: true,
});

// User Skills (which skills a user has selected)
export const userSkills = pgTable("user_skills", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  skillId: varchar("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  targetPracticesPerDay: integer("target_practices_per_day").notNull().default(1),
  totalXp: integer("total_xp").notNull().default(0),
  practicesCompleted: integer("practices_completed").notNull().default(0),
});

// Practice Logs (track completed practices)
export const practiceLogs = pgTable("practice_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  practiceId: varchar("practice_id").notNull().references(() => microPractices.id, { onDelete: "cascade" }),
  skillId: varchar("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  xpEarned: integer("xp_earned").notNull(),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
  notes: text("notes"),
});

// Achievements
export const achievements = pgTable("achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  requirement: text("requirement").notNull(),
  xpReward: integer("xp_reward").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
});

// User Achievements
export const userAchievements = pgTable("user_achievements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  achievementId: varchar("achievement_id").notNull().references(() => achievements.id, { onDelete: "cascade" }),
  earnedAt: timestamp("earned_at").notNull().defaultNow(),
});

// Nudges
export const nudges = pgTable("nudges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillId: varchar("skill_id").references(() => skills.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  triggerType: nudgeTriggerEnum("trigger_type").notNull(),
  triggerValue: text("trigger_value"),
  isActive: boolean("is_active").notNull().default(true),
});

// Auth Tokens (for session management)
export const authTokens = pgTable("auth_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  token: text("token").notNull().unique(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Resources (videos, books, articles linked to skills)
export const resources = pgTable("resources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  skillId: varchar("skill_id").notNull().references(() => skills.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  url: text("url").notNull(),
  type: resourceTypeEnum("type").notNull(),
  author: text("author"),
  isActive: boolean("is_active").notNull().default(true),
  order: integer("order").notNull().default(0),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  userSkills: many(userSkills),
  practiceLogs: many(practiceLogs),
  userAchievements: many(userAchievements),
}));

export const skillsRelations = relations(skills, ({ many }) => ({
  practiceSkills: many(practiceSkills),
  userSkills: many(userSkills),
  practiceLogs: many(practiceLogs),
  nudges: many(nudges),
  resources: many(resources),
}));

export const resourcesRelations = relations(resources, ({ one }) => ({
  skill: one(skills, {
    fields: [resources.skillId],
    references: [skills.id],
  }),
}));

export const microPracticesRelations = relations(microPractices, ({ many }) => ({
  practiceSkills: many(practiceSkills),
  practiceLogs: many(practiceLogs),
}));

export const practiceSkillsRelations = relations(practiceSkills, ({ one }) => ({
  practice: one(microPractices, {
    fields: [practiceSkills.practiceId],
    references: [microPractices.id],
  }),
  skill: one(skills, {
    fields: [practiceSkills.skillId],
    references: [skills.id],
  }),
}));

export const userSkillsRelations = relations(userSkills, ({ one }) => ({
  user: one(users, {
    fields: [userSkills.userId],
    references: [users.id],
  }),
  skill: one(skills, {
    fields: [userSkills.skillId],
    references: [skills.id],
  }),
}));

export const practiceLogsRelations = relations(practiceLogs, ({ one }) => ({
  user: one(users, {
    fields: [practiceLogs.userId],
    references: [users.id],
  }),
  practice: one(microPractices, {
    fields: [practiceLogs.practiceId],
    references: [microPractices.id],
  }),
  skill: one(skills, {
    fields: [practiceLogs.skillId],
    references: [skills.id],
  }),
}));

export const achievementsRelations = relations(achievements, ({ many }) => ({
  userAchievements: many(userAchievements),
}));

export const userAchievementsRelations = relations(userAchievements, ({ one }) => ({
  user: one(users, {
    fields: [userAchievements.userId],
    references: [users.id],
  }),
  achievement: one(achievements, {
    fields: [userAchievements.achievementId],
    references: [achievements.id],
  }),
}));

export const nudgesRelations = relations(nudges, ({ one }) => ({
  skill: one(skills, {
    fields: [nudges.skillId],
    references: [skills.id],
  }),
}));

// Insert Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  xp: true,
  level: true,
  currentStreak: true,
  longestStreak: true,
  lastActiveDate: true,
  resetToken: true,
  resetTokenExpiry: true,
  createdAt: true,
});

export const insertSkillSchema = createInsertSchema(skills).omit({
  id: true,
});

export const insertMicroPracticeSchema = createInsertSchema(microPractices).omit({
  id: true,
});

export const insertUserSkillSchema = createInsertSchema(userSkills).omit({
  id: true,
  totalXp: true,
  practicesCompleted: true,
});

export const insertPracticeLogSchema = createInsertSchema(practiceLogs).omit({
  id: true,
  completedAt: true,
});

export const insertAchievementSchema = createInsertSchema(achievements).omit({
  id: true,
});

export const insertUserAchievementSchema = createInsertSchema(userAchievements).omit({
  id: true,
  earnedAt: true,
});

export const insertNudgeSchema = createInsertSchema(nudges).omit({
  id: true,
});

export const insertResourceSchema = createInsertSchema(resources).omit({
  id: true,
});

// Auth schemas
export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Skill = typeof skills.$inferSelect;
export type InsertSkill = z.infer<typeof insertSkillSchema>;
export type MicroPractice = typeof microPractices.$inferSelect;
export type InsertMicroPractice = z.infer<typeof insertMicroPracticeSchema>;
export type UserSkill = typeof userSkills.$inferSelect;
export type InsertUserSkill = z.infer<typeof insertUserSkillSchema>;
export type PracticeLog = typeof practiceLogs.$inferSelect;
export type InsertPracticeLog = z.infer<typeof insertPracticeLogSchema>;
export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;
export type UserAchievement = typeof userAchievements.$inferSelect;
export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;
export type Nudge = typeof nudges.$inferSelect;
export type InsertNudge = z.infer<typeof insertNudgeSchema>;
export type Resource = typeof resources.$inferSelect;
export type InsertResource = z.infer<typeof insertResourceSchema>;
export type PracticeSkill = typeof practiceSkills.$inferSelect;
export type InsertPracticeSkill = z.infer<typeof insertPracticeSkillSchema>;

// Extended types for frontend use
export type UserWithStats = User & {
  totalPractices: number;
  skillsCount: number;
};

export type SkillWithPractices = Skill & {
  practices: MicroPractice[];
  practiceCount: number;
};

export type UserSkillWithDetails = UserSkill & {
  skill: Skill;
  recentPractices: PracticeLog[];
  progressPercentage: number;
};

export type PracticeLogWithDetails = PracticeLog & {
  practice: MicroPractice;
  skill: Skill;
};

export type AchievementWithStatus = Achievement & {
  earned: boolean;
  earnedAt?: Date;
};

export type ResourceWithSkill = Resource & {
  skill: Skill;
};

export type MicroPracticeWithSkills = MicroPractice & {
  skills: Skill[];
};
