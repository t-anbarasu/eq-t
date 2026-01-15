import {
  users, skills, microPractices, userSkills, practiceLogs, achievements, userAchievements, nudges, resources, practiceSkills,
  type User, type InsertUser, type Skill, type InsertSkill, type MicroPractice, type InsertMicroPractice,
  type UserSkill, type InsertUserSkill, type PracticeLog, type InsertPracticeLog,
  type Achievement, type InsertAchievement, type UserAchievement, type InsertUserAchievement,
  type Nudge, type InsertNudge, type Resource, type InsertResource, type MicroPracticeWithSkills
} from "../shared/schema-mysql";
import { db } from "./db-mysql";
import { eq, and, desc, sql, gte, inArray } from "drizzle-orm";
import { randomUUID } from "crypto";

function generateId(): string {
  return randomUUID();
}

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<User>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  // Skills
  getSkill(id: string): Promise<Skill | undefined>;
  getAllSkills(): Promise<Skill[]>;
  getActiveSkills(): Promise<Skill[]>;
  createSkill(skill: InsertSkill): Promise<Skill>;
  updateSkill(id: string, data: Partial<Skill>): Promise<Skill | undefined>;
  deleteSkill(id: string): Promise<void>;

  // Micro Practices
  getPractice(id: string): Promise<MicroPractice | undefined>;
  getPracticeWithSkills(id: string): Promise<MicroPracticeWithSkills | undefined>;
  getAllPractices(): Promise<MicroPracticeWithSkills[]>;
  getPracticesBySkillIds(skillIds: string[]): Promise<MicroPracticeWithSkills[]>;
  createPractice(practice: InsertMicroPractice, skillIds: string[]): Promise<MicroPractice>;
  updatePractice(id: string, data: Partial<MicroPractice>, skillIds?: string[]): Promise<MicroPractice | undefined>;
  deletePractice(id: string): Promise<void>;
  setPracticeSkills(practiceId: string, skillIds: string[]): Promise<void>;
  getSkillsForPractice(practiceId: string): Promise<Skill[]>;

  // User Skills
  getUserSkills(userId: string): Promise<(UserSkill & { skill: Skill })[]>;
  getUserSkill(userId: string, skillId: string): Promise<UserSkill | undefined>;
  setUserSkills(userId: string, skillIds: string[]): Promise<void>;
  updateUserSkill(id: string, data: Partial<UserSkill>): Promise<UserSkill | undefined>;

  // Practice Logs
  createPracticeLog(log: InsertPracticeLog): Promise<PracticeLog>;
  getUserPracticeLogs(userId: string, limit?: number): Promise<PracticeLog[]>;
  getTodayPracticeLogsForUser(userId: string): Promise<PracticeLog[]>;
  getTodayPracticeCountBySkill(userId: string, skillId: string): Promise<number>;

  // Achievements
  getAchievement(id: string): Promise<Achievement | undefined>;
  getAllAchievements(): Promise<Achievement[]>;
  createAchievement(achievement: InsertAchievement): Promise<Achievement>;
  updateAchievement(id: string, data: Partial<Achievement>): Promise<Achievement | undefined>;
  deleteAchievement(id: string): Promise<void>;

  // User Achievements
  getUserAchievements(userId: string): Promise<(UserAchievement & { achievement: Achievement })[]>;
  awardAchievement(userId: string, achievementId: string): Promise<UserAchievement>;
  hasAchievement(userId: string, achievementId: string): Promise<boolean>;

  // Nudges
  getNudge(id: string): Promise<Nudge | undefined>;
  getAllNudges(): Promise<(Nudge & { skill?: Skill })[]>;
  createNudge(nudge: InsertNudge): Promise<Nudge>;
  updateNudge(id: string, data: Partial<Nudge>): Promise<Nudge | undefined>;
  deleteNudge(id: string): Promise<void>;

  // Resources
  getResource(id: string): Promise<Resource | undefined>;
  getAllResources(): Promise<(Resource & { skill: Skill })[]>;
  getResourcesBySkill(skillId: string): Promise<Resource[]>;
  getActiveResources(): Promise<(Resource & { skill: Skill })[]>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: string, data: Partial<Resource>): Promise<Resource | undefined>;
  deleteResource(id: string): Promise<void>;

  // Stats
  getAdminStats(): Promise<{
    totalUsers: number;
    activeUsers: number;
    totalSkills: number;
    totalPractices: number;
    practicesCompletedToday: number;
    newUsersThisWeek: number;
  }>;

  // Analytics
  getSkillUsageStats(): Promise<{
    skillId: string;
    skillName: string;
    totalCompletions: number;
    uniqueUsers: number;
  }[]>;
  
  getPracticeUsageStats(): Promise<{
    practiceId: string;
    practiceName: string;
    skillName: string;
    totalCompletions: number;
  }[]>;
  
  getTopActiveUsers(limit?: number): Promise<{
    userId: string;
    userName: string;
    email: string;
    totalCompletions: number;
    currentStreak: number;
    totalXp: number;
    level: number;
  }[]>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = generateId();
    await db.insert(users).values({
      id,
      ...insertUser,
    });
    const [user] = await db.select().from(users).where(eq(users.id, id));
    if (!user) {
      throw new Error("Failed to create user");
    }
    return user;
  }

  async updateUser(id: string, data: Partial<User>): Promise<User | undefined> {
    await db.update(users).set(data).where(eq(users.id, id));
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Skills
  async getSkill(id: string): Promise<Skill | undefined> {
    const [skill] = await db.select().from(skills).where(eq(skills.id, id));
    return skill || undefined;
  }

  async getAllSkills(): Promise<Skill[]> {
    return db.select().from(skills).orderBy(skills.order);
  }

  async getActiveSkills(): Promise<Skill[]> {
    return db.select().from(skills).where(eq(skills.isActive, true)).orderBy(skills.order);
  }

  async createSkill(insertSkill: InsertSkill): Promise<Skill> {
    const id = generateId();
    await db.insert(skills).values({
      id,
      ...insertSkill,
    });
    const [skill] = await db.select().from(skills).where(eq(skills.id, id));
    if (!skill) {
      throw new Error("Failed to create skill");
    }
    return skill;
  }

  async updateSkill(id: string, data: Partial<Skill>): Promise<Skill | undefined> {
    await db.update(skills).set(data).where(eq(skills.id, id));
    const [skill] = await db.select().from(skills).where(eq(skills.id, id));
    return skill || undefined;
  }

  async deleteSkill(id: string): Promise<void> {
    await db.delete(skills).where(eq(skills.id, id));
  }

  // Micro Practices
  async getPractice(id: string): Promise<MicroPractice | undefined> {
    const [practice] = await db.select().from(microPractices).where(eq(microPractices.id, id));
    return practice || undefined;
  }

  async getPracticeWithSkills(id: string): Promise<MicroPracticeWithSkills | undefined> {
    const practice = await this.getPractice(id);
    if (!practice) return undefined;
    const practiceSkillList = await this.getSkillsForPractice(id);
    return { ...practice, skills: practiceSkillList };
  }

  async getAllPractices(): Promise<MicroPracticeWithSkills[]> {
    const allPractices = await db.select().from(microPractices).orderBy(microPractices.order);
    
    const results: MicroPracticeWithSkills[] = [];
    for (const practice of allPractices) {
      const practiceSkillList = await this.getSkillsForPractice(practice.id);
      results.push({ ...practice, skills: practiceSkillList });
    }
    return results;
  }

  async getPracticesBySkillIds(skillIds: string[]): Promise<MicroPracticeWithSkills[]> {
    if (skillIds.length === 0) return [];
    
    const practiceSkillRows = await db
      .select()
      .from(practiceSkills)
      .where(inArray(practiceSkills.skillId, skillIds));
    
    const practiceIds = Array.from(new Set(practiceSkillRows.map(ps => ps.practiceId)));
    if (practiceIds.length === 0) return [];
    
    const practices = await db
      .select()
      .from(microPractices)
      .where(and(
        inArray(microPractices.id, practiceIds),
        eq(microPractices.isActive, true)
      ))
      .orderBy(microPractices.order);
    
    const results: MicroPracticeWithSkills[] = [];
    for (const practice of practices) {
      const practiceSkillList = await this.getSkillsForPractice(practice.id);
      results.push({ ...practice, skills: practiceSkillList });
    }
    return results;
  }

  async createPractice(insertPractice: InsertMicroPractice, skillIds: string[]): Promise<MicroPractice> {
    const id = generateId();
    await db.insert(microPractices).values({
      id,
      ...insertPractice,
    });
    const [practice] = await db.select().from(microPractices).where(eq(microPractices.id, id));
    if (!practice) {
      throw new Error("Failed to create practice");
    }
    if (skillIds.length > 0) {
      await this.setPracticeSkills(practice.id, skillIds);
    }
    return practice;
  }

  async updatePractice(id: string, data: Partial<MicroPractice>, skillIds?: string[]): Promise<MicroPractice | undefined> {
    await db.update(microPractices).set(data).where(eq(microPractices.id, id));
    const [practice] = await db.select().from(microPractices).where(eq(microPractices.id, id));
    if (skillIds !== undefined) {
      await this.setPracticeSkills(id, skillIds);
    }
    return practice || undefined;
  }

  async deletePractice(id: string): Promise<void> {
    await db.delete(microPractices).where(eq(microPractices.id, id));
  }

  async setPracticeSkills(practiceId: string, skillIds: string[]): Promise<void> {
    await db.delete(practiceSkills).where(eq(practiceSkills.practiceId, practiceId));
    if (skillIds.length > 0) {
      await db.insert(practiceSkills).values(
        skillIds.map((skillId) => ({ id: generateId(), practiceId, skillId }))
      );
    }
  }

  async getSkillsForPractice(practiceId: string): Promise<Skill[]> {
    const results = await db
      .select()
      .from(practiceSkills)
      .leftJoin(skills, eq(practiceSkills.skillId, skills.id))
      .where(eq(practiceSkills.practiceId, practiceId));
    
    return results.map(r => r.skills!).filter(Boolean);
  }

  // User Skills
  async getUserSkills(userId: string): Promise<(UserSkill & { skill: Skill })[]> {
    const results = await db
      .select()
      .from(userSkills)
      .leftJoin(skills, eq(userSkills.skillId, skills.id))
      .where(eq(userSkills.userId, userId));

    return results.map((r) => ({
      ...r.user_skills,
      skill: r.skills!,
    }));
  }

  async getUserSkill(userId: string, skillId: string): Promise<UserSkill | undefined> {
    const [userSkill] = await db
      .select()
      .from(userSkills)
      .where(and(eq(userSkills.userId, userId), eq(userSkills.skillId, skillId)));
    return userSkill || undefined;
  }

  async setUserSkills(userId: string, skillIds: string[]): Promise<void> {
    await db.delete(userSkills).where(eq(userSkills.userId, userId));
    if (skillIds.length > 0) {
      await db.insert(userSkills).values(
        skillIds.map((skillId) => ({
          id: generateId(),
          userId,
          skillId,
          targetPracticesPerDay: 1,
        }))
      );
    }
  }

  async updateUserSkill(id: string, data: Partial<UserSkill>): Promise<UserSkill | undefined> {
    await db.update(userSkills).set(data).where(eq(userSkills.id, id));
    const [userSkill] = await db.select().from(userSkills).where(eq(userSkills.id, id));
    return userSkill || undefined;
  }

  // Practice Logs
  async createPracticeLog(insertLog: InsertPracticeLog): Promise<PracticeLog> {
    const id = generateId();
    await db.insert(practiceLogs).values({
      id,
      ...insertLog,
    });
    const [log] = await db.select().from(practiceLogs).where(eq(practiceLogs.id, id));
    if (!log) {
      throw new Error("Failed to create practice log");
    }
    return log;
  }

  async getUserPracticeLogs(userId: string, limit = 50): Promise<PracticeLog[]> {
    return db
      .select()
      .from(practiceLogs)
      .where(eq(practiceLogs.userId, userId))
      .orderBy(desc(practiceLogs.completedAt))
      .limit(limit);
  }

  async getTodayPracticeLogsForUser(userId: string): Promise<PracticeLog[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return db
      .select()
      .from(practiceLogs)
      .where(and(eq(practiceLogs.userId, userId), gte(practiceLogs.completedAt, today)));
  }

  async getTodayPracticeCountBySkill(userId: string, skillId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(practiceLogs)
      .where(
        and(
          eq(practiceLogs.userId, userId),
          eq(practiceLogs.skillId, skillId),
          gte(practiceLogs.completedAt, today)
        )
      );

    return Number(result[0]?.count || 0);
  }

  // Achievements
  async getAchievement(id: string): Promise<Achievement | undefined> {
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, id));
    return achievement || undefined;
  }

  async getAllAchievements(): Promise<Achievement[]> {
    return db.select().from(achievements);
  }

  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const id = generateId();
    await db.insert(achievements).values({
      id,
      ...insertAchievement,
    });
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, id));
    if (!achievement) {
      throw new Error("Failed to create achievement");
    }
    return achievement;
  }

  async updateAchievement(id: string, data: Partial<Achievement>): Promise<Achievement | undefined> {
    await db.update(achievements).set(data).where(eq(achievements.id, id));
    const [achievement] = await db.select().from(achievements).where(eq(achievements.id, id));
    return achievement || undefined;
  }

  async deleteAchievement(id: string): Promise<void> {
    await db.delete(achievements).where(eq(achievements.id, id));
  }

  // User Achievements
  async getUserAchievements(userId: string): Promise<(UserAchievement & { achievement: Achievement })[]> {
    const results = await db
      .select()
      .from(userAchievements)
      .leftJoin(achievements, eq(userAchievements.achievementId, achievements.id))
      .where(eq(userAchievements.userId, userId));

    return results.map((r) => ({
      ...r.user_achievements,
      achievement: r.achievements!,
    }));
  }

  async awardAchievement(userId: string, achievementId: string): Promise<UserAchievement> {
    const id = generateId();
    const [userAchievement] = await db
      .insert(userAchievements)
      .values({ id, userId, achievementId });
    const [row] = await db.select().from(userAchievements).where(eq(userAchievements.id, id));
    if (!row) {
      throw new Error("Failed to award achievement");
    }
    return row;
  }

  async hasAchievement(userId: string, achievementId: string): Promise<boolean> {
    const [result] = await db
      .select()
      .from(userAchievements)
      .where(and(eq(userAchievements.userId, userId), eq(userAchievements.achievementId, achievementId)));
    return !!result;
  }

  // Nudges
  async getNudge(id: string): Promise<Nudge | undefined> {
    const [nudge] = await db.select().from(nudges).where(eq(nudges.id, id));
    return nudge || undefined;
  }

  async getAllNudges(): Promise<(Nudge & { skill?: Skill })[]> {
    const results = await db
      .select()
      .from(nudges)
      .leftJoin(skills, eq(nudges.skillId, skills.id));

    return results.map((r) => ({
      ...r.nudges,
      skill: r.skills || undefined,
    }));
  }

  async createNudge(insertNudge: InsertNudge): Promise<Nudge> {
    const id = generateId();
    await db.insert(nudges).values({
      id,
      ...insertNudge,
    });
    const [nudge] = await db.select().from(nudges).where(eq(nudges.id, id));
    if (!nudge) {
      throw new Error("Failed to create nudge");
    }
    return nudge;
  }

  async updateNudge(id: string, data: Partial<Nudge>): Promise<Nudge | undefined> {
    await db.update(nudges).set(data).where(eq(nudges.id, id));
    const [nudge] = await db.select().from(nudges).where(eq(nudges.id, id));
    return nudge || undefined;
  }

  async deleteNudge(id: string): Promise<void> {
    await db.delete(nudges).where(eq(nudges.id, id));
  }

  // Resources
  async getResource(id: string): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource || undefined;
  }

  async getAllResources(): Promise<(Resource & { skill: Skill })[]> {
    const results = await db
      .select()
      .from(resources)
      .leftJoin(skills, eq(resources.skillId, skills.id))
      .orderBy(resources.order);

    return results.map((r) => ({
      ...r.resources,
      skill: r.skills!,
    }));
  }

  async getResourcesBySkill(skillId: string): Promise<Resource[]> {
    return db
      .select()
      .from(resources)
      .where(and(eq(resources.skillId, skillId), eq(resources.isActive, true)))
      .orderBy(resources.order);
  }

  async getActiveResources(): Promise<(Resource & { skill: Skill })[]> {
    const results = await db
      .select()
      .from(resources)
      .leftJoin(skills, eq(resources.skillId, skills.id))
      .where(and(eq(resources.isActive, true), eq(skills.isActive, true)))
      .orderBy(resources.order);

    return results.map((r) => ({
      ...r.resources,
      skill: r.skills!,
    }));
  }

  async createResource(insertResource: InsertResource): Promise<Resource> {
    const id = generateId();
    await db.insert(resources).values({
      id,
      ...insertResource,
    });
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    if (!resource) {
      throw new Error("Failed to create resource");
    }
    return resource;
  }

  async updateResource(id: string, data: Partial<Resource>): Promise<Resource | undefined> {
    await db.update(resources).set(data).where(eq(resources.id, id));
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource || undefined;
  }

  async deleteResource(id: string): Promise<void> {
    await db.delete(resources).where(eq(resources.id, id));
  }

  // Stats
  async getAdminStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [totalUsersResult] = await db.select({ count: sql<number>`count(*)` }).from(users);
    const [activeUsersResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(eq(users.isActive, true));
    const [totalSkillsResult] = await db.select({ count: sql<number>`count(*)` }).from(skills);
    const [totalPracticesResult] = await db.select({ count: sql<number>`count(*)` }).from(microPractices);
    const [todayCompletionsResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(practiceLogs)
      .where(gte(practiceLogs.completedAt, today));
    const [newUsersResult] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users)
      .where(gte(users.createdAt, oneWeekAgo));

    return {
      totalUsers: Number(totalUsersResult?.count || 0),
      activeUsers: Number(activeUsersResult?.count || 0),
      totalSkills: Number(totalSkillsResult?.count || 0),
      totalPractices: Number(totalPracticesResult?.count || 0),
      practicesCompletedToday: Number(todayCompletionsResult?.count || 0),
      newUsersThisWeek: Number(newUsersResult?.count || 0),
    };
  }

  async getSkillUsageStats() {
    const results = await db
      .select({
        skillId: skills.id,
        skillName: skills.name,
        totalCompletions: sql<number>`count(${practiceLogs.id})`,
        uniqueUsers: sql<number>`count(distinct ${practiceLogs.userId})`,
      })
      .from(skills)
      .leftJoin(practiceLogs, eq(practiceLogs.skillId, skills.id))
      .groupBy(skills.id, skills.name)
      .orderBy(desc(sql`count(${practiceLogs.id})`));

    return results.map(r => ({
      skillId: r.skillId,
      skillName: r.skillName,
      totalCompletions: Number(r.totalCompletions || 0),
      uniqueUsers: Number(r.uniqueUsers || 0),
    }));
  }

  async getPracticeUsageStats() {
    const results = await db
      .select({
        practiceId: microPractices.id,
        practiceName: microPractices.name,
        skillName: skills.name,
        totalCompletions: sql<number>`count(${practiceLogs.id})`,
      })
      .from(microPractices)
      .leftJoin(practiceSkills, eq(practiceSkills.practiceId, microPractices.id))
      .leftJoin(skills, eq(skills.id, practiceSkills.skillId))
      .leftJoin(practiceLogs, eq(practiceLogs.practiceId, microPractices.id))
      .groupBy(microPractices.id, microPractices.name, skills.name)
      .orderBy(desc(sql`count(${practiceLogs.id})`))
      .limit(20);

    return results.map(r => ({
      practiceId: r.practiceId,
      practiceName: r.practiceName,
      skillName: r.skillName || "Unknown",
      totalCompletions: Number(r.totalCompletions || 0),
    }));
  }

  async getTopActiveUsers(limit: number = 10) {
    const results = await db
      .select({
        userId: users.id,
        userName: users.name,
        email: users.email,
        totalCompletions: sql<number>`count(${practiceLogs.id})`,
        currentStreak: users.currentStreak,
        totalXp: users.xp,
        level: users.level,
      })
      .from(users)
      .leftJoin(practiceLogs, eq(practiceLogs.userId, users.id))
      .where(eq(users.role, "user"))
      .groupBy(users.id, users.name, users.email, users.currentStreak, users.xp, users.level)
      .orderBy(desc(sql`count(${practiceLogs.id})`))
      .limit(limit);

    return results.map(r => ({
      userId: r.userId,
      userName: r.userName,
      email: r.email,
      totalCompletions: Number(r.totalCompletions || 0),
      currentStreak: r.currentStreak,
      totalXp: r.totalXp,
      level: r.level,
    }));
  }
}

export const storage = new DatabaseStorage();
