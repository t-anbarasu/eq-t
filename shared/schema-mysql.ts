import { sql, relations } from "drizzle-orm";
import { mysqlTable, text, varchar, int, boolean, timestamp, mysqlEnum } from "drizzle-orm/mysql-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enums for MySQL
export const userRoleEnum = mysqlEnum("role", ["admin", "user"]);
export const difficultyEnum = mysqlEnum("difficulty", ["beginner", "intermediate", "advanced"]);
export const nudgeTriggerEnum = mysqlEnum("trigger_type", ["time_based", "streak_reminder", "inactivity", "achievement"]);
export const resourceTypeEnum = mysqlEnum("type", ["video", "book", "article"]);

// Users table
export const users = mysqlTable("users", {
  id: varchar("id", { length: 36 }).primaryKey(),
  email: text("email").notNull(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum.notNull().default("user"),
  xp: int("xp").notNull().default(0),
  level: int("level").notNull().default(1),
  currentStreak: int("current_streak").notNull().default(0),
  longestStreak: int("longest_streak").notNull().default(0),
  lastActiveDate: text("last_active_date"),
  isActive: boolean("is_active").notNull().default(true),
  resetToken: text("reset_token"),
  resetTokenExpiry: timestamp("reset_token_expiry"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Skills table
export const skills = mysqlTable("skills", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  order: int("order").notNull().default(0),
});

// Micro Practices table
export const microPractices = mysqlTable("micro_practices", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  instructions: text("instructions").notNull(),
  estimatedMinutes: int("estimated_minutes").notNull().default(2),
  difficulty: difficultyEnum.notNull().default("beginner"),
  xpReward: int("xp_reward").notNull().default(10),
  isActive: boolean("is_active").notNull().default(true),
  order: int("order").notNull().default(0),
});

// Practice Skills junction table
export const practiceSkills = mysqlTable("practice_skills", {
  id: varchar("id", { length: 36 }).primaryKey(),
  practiceId: varchar("practice_id", { length: 36 }).notNull(),
  skillId: varchar("skill_id", { length: 36 }).notNull(),
});

// User Skills
export const userSkills = mysqlTable("user_skills", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  skillId: varchar("skill_id", { length: 36 }).notNull(),
  targetPracticesPerDay: int("target_practices_per_day").notNull().default(1),
  totalXp: int("total_xp").notNull().default(0),
  practicesCompleted: int("practices_completed").notNull().default(0),
});

// Practice Logs
export const practiceLogs = mysqlTable("practice_logs", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  practiceId: varchar("practice_id", { length: 36 }).notNull(),
  skillId: varchar("skill_id", { length: 36 }).notNull(),
  xpEarned: int("xp_earned").notNull(),
  completedAt: timestamp("completed_at").notNull().defaultNow(),
  notes: text("notes"),
});

// Achievements
export const achievements = mysqlTable("achievements", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(),
  requirement: text("requirement").notNull(),
  xpReward: int("xp_reward").notNull().default(50),
  isActive: boolean("is_active").notNull().default(true),
});

// User Achievements
export const userAchievements = mysqlTable("user_achievements", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  achievementId: varchar("achievement_id", { length: 36 }).notNull(),
  earnedAt: timestamp("earned_at").notNull().defaultNow(),
});

// Nudges
export const nudges = mysqlTable("nudges", {
  id: varchar("id", { length: 36 }).primaryKey(),
  skillId: varchar("skill_id", { length: 36 }),
  title: text("title").notNull(),
  message: text("message").notNull(),
  triggerType: nudgeTriggerEnum.notNull(),
  triggerValue: text("trigger_value"),
  isActive: boolean("is_active").notNull().default(true),
});

// Auth Tokens
export const authTokens = mysqlTable("auth_tokens", {
  id: varchar("id", { length: 36 }).primaryKey(),
  token: text("token").notNull(),
  userId: varchar("user_id", { length: 36 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Resources
export const resources = mysqlTable("resources", {
  id: varchar("id", { length: 36 }).primaryKey(),
  skillId: varchar("skill_id", { length: 36 }).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  url: text("url").notNull(),
  type: resourceTypeEnum.notNull(),
  author: text("author"),
  isActive: boolean("is_active").notNull().default(true),
  order: int("order").notNull().default(0),
});

// Relations (same structure, different table references)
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

export const insertPracticeSkillSchema = createInsertSchema(practiceSkills).omit({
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

// Types (same as PostgreSQL version)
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
