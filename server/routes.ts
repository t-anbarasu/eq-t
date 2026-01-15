import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { db } from "./db-mysql";
import { storage } from "./storage";
import { hash, compare } from "bcrypt";
import { randomBytes, randomUUID } from "crypto";
import { eq, and, gt } from "drizzle-orm";
import { sendPasswordResetEmail, sendWelcomeEmail } from "./email";
import {
  registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema,
  insertSkillSchema, insertMicroPracticeSchema, insertAchievementSchema, insertNudgeSchema, insertResourceSchema,
  authTokens
} from "../shared/schema-mysql";
import { z } from "zod";

const SALT_ROUNDS = 10;

// Generate a secure token
function generateAuthToken(): string {
  return randomBytes(32).toString("hex");
}

// Create and store a token in the database
async function createAuthToken(userId: string): Promise<string> {
  const token = generateAuthToken();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
  
  await db.insert(authTokens).values({
    id: randomUUID(),
    token,
    userId,
    expiresAt,
  });
  
  return token;
}

// Validate token and get userId
async function validateToken(token: string): Promise<string | null> {
  const [result] = await db.select()
    .from(authTokens)
    .where(and(
      eq(authTokens.token, token),
      gt(authTokens.expiresAt, new Date())
    ))
    .limit(1);
  
  return result?.userId || null;
}

// Delete a token (logout)
async function deleteToken(token: string): Promise<void> {
  await db.delete(authTokens).where(eq(authTokens.token, token));
}

// Auth middleware using Bearer token
async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  const token = authHeader.substring(7);
  const userId = await validateToken(token);
  
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  (req as any).userId = userId;
  next();
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  const token = authHeader.substring(7);
  const userId = await validateToken(token);
  
  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  
  const user = await storage.getUser(userId);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Forbidden" });
  }
  
  (req as any).userId = userId;
  next();
}

// Helper to get today's date string for streak tracking
function getTodayString(): string {
  return new Date().toISOString().split("T")[0];
}

// Helper to calculate level from XP
function calculateLevel(xp: number): number {
  return Math.floor(xp / 100) + 1;
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // ============ AUTH ROUTES ============

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);

      const existingUser = await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const hashedPassword = await hash(data.password, SALT_ROUNDS);
      const user = await storage.createUser({
        email: data.email,
        password: hashedPassword,
        name: data.name,
        role: "user",
        isActive: true,
      });

      const token = await createAuthToken(user.id);
      const { password, ...safeUser } = user;
      
      sendWelcomeEmail(user.email, user.name).catch(err => {
        console.error("Failed to send welcome email:", err);
      });
      
      res.json({ user: safeUser, token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Register error:", error);
      res.status(500).json({ error: "Registration failed" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const data = loginSchema.parse(req.body);

      const user = await storage.getUserByEmail(data.email);
      if (!user) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      if (!user.isActive) {
        return res.status(401).json({ error: "Account is deactivated" });
      }

      const isValid = await compare(data.password, user.password);
      if (!isValid) {
        return res.status(401).json({ error: "Invalid email or password" });
      }

      const token = await createAuthToken(user.id);
      const { password, ...safeUser } = user;
      res.json({ user: safeUser, token });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Login error:", error);
      res.status(500).json({ error: "Login failed" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      await deleteToken(token);
    }
    res.json({ success: true });
  });

  app.get("/api/auth/me", async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    
    const token = authHeader.substring(7);
    const userId = await validateToken(token);
    
    if (!userId) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const user = await storage.getUser(userId);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }

    const { password, ...safeUser } = user;
    res.json({ user: safeUser });
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const data = forgotPasswordSchema.parse(req.body);
      const user = await storage.getUserByEmail(data.email);

      // Always return success to prevent email enumeration
      if (!user) {
        return res.json({ success: true });
      }

      const resetToken = randomBytes(32).toString("hex");
      const hashedToken = await hash(resetToken, SALT_ROUNDS);
      const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await storage.updateUser(user.id, { resetToken: hashedToken, resetTokenExpiry });

      const emailSent = await sendPasswordResetEmail(user.email, resetToken, user.name);
      if (!emailSent) {
        console.log(`Password reset token for ${data.email}: ${resetToken}`);
      }

      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Request failed" });
    }
  });

  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const data = resetPasswordSchema.parse(req.body);

      // Find user with valid reset token
      const allUsers = await storage.getAllUsers();
      let matchedUser = null;

      for (const user of allUsers) {
        if (user.resetToken && user.resetTokenExpiry) {
          const isValidToken = await compare(data.token, user.resetToken);
          const isNotExpired = new Date(user.resetTokenExpiry) > new Date();
          if (isValidToken && isNotExpired) {
            matchedUser = user;
            break;
          }
        }
      }

      if (!matchedUser) {
        return res.status(400).json({ error: "Invalid or expired reset token" });
      }

      const hashedPassword = await hash(data.password, SALT_ROUNDS);
      await storage.updateUser(matchedUser.id, {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
      });

      res.json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      res.status(500).json({ error: "Password reset failed" });
    }
  });

  // ============ PUBLIC ROUTES ============

  app.get("/api/skills", async (req, res) => {
    try {
      const skills = await storage.getActiveSkills();
      res.json(skills);
    } catch (error) {
      console.error("Get skills error:", error);
      res.status(500).json({ error: "Failed to get skills" });
    }
  });

  // ============ USER ROUTES ============

  app.get("/api/user/dashboard", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const userSkillsData = await storage.getUserSkills(userId);
      const todayLogs = await storage.getTodayPracticeLogsForUser(userId);
      const allLogs = await storage.getUserPracticeLogs(userId);
      const userAchievementsData = await storage.getUserAchievements(userId);
      const allAchievements = await storage.getAllAchievements();

      // Get today's completion count per skill
      const userSkillsWithProgress = await Promise.all(
        userSkillsData.map(async (us) => {
          const todayCompleted = await storage.getTodayPracticeCountBySkill(userId, us.skillId);
          return {
            ...us,
            todayCompleted,
          };
        })
      );

      // Get achievements with earned status
      const recentAchievements = allAchievements.slice(0, 6).map((achievement) => {
        const earned = userAchievementsData.find((ua) => ua.achievementId === achievement.id);
        return {
          ...achievement,
          earned: !!earned,
          earnedAt: earned?.earnedAt,
        };
      });

      res.json({
        user: {
          xp: user.xp,
          level: user.level,
          currentStreak: user.currentStreak,
          longestStreak: user.longestStreak,
        },
        todayPractices: todayLogs.length,
        totalPractices: allLogs.length,
        userSkills: userSkillsWithProgress,
        recentAchievements,
      });
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ error: "Failed to load dashboard" });
    }
  });

  app.get("/api/user/skills", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const userSkills = await storage.getUserSkills(userId);
      res.json(userSkills);
    } catch (error) {
      console.error("Get user skills error:", error);
      res.status(500).json({ error: "Failed to get skills" });
    }
  });

  app.post("/api/user/skills", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { skillIds } = req.body;

      if (!Array.isArray(skillIds)) {
        return res.status(400).json({ error: "skillIds must be an array" });
      }

      await storage.setUserSkills(userId, skillIds);
      const userSkills = await storage.getUserSkills(userId);
      res.json(userSkills);
    } catch (error) {
      console.error("Set user skills error:", error);
      res.status(500).json({ error: "Failed to update skills" });
    }
  });

  app.get("/api/user/skills/:skillId/practices", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { skillId } = req.params;

      const skill = await storage.getSkill(skillId);
      if (!skill) {
        return res.status(404).json({ error: "Skill not found" });
      }

      const practices = await storage.getPracticesBySkillIds([skillId]);
      const todayLogs = await storage.getTodayPracticeLogsForUser(userId);

      const practicesWithStatus = practices.map((practice) => ({
        ...practice,
        isCompleted: todayLogs.some((log) => log.practiceId === practice.id && log.skillId === skillId),
      }));

      res.json({ skill, practices: practicesWithStatus });
    } catch (error) {
      console.error("Get skill practices error:", error);
      res.status(500).json({ error: "Failed to get practices" });
    }
  });

  // Get all micro-practices for user's selected skills
  app.get("/api/user/practices", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const userSkills = await storage.getUserSkills(userId);
      
      if (userSkills.length === 0) {
        return res.json([]);
      }

      const skillIds = userSkills.map(us => us.skillId);
      const practices = await storage.getPracticesBySkillIds(skillIds);
      const todayLogs = await storage.getTodayPracticeLogsForUser(userId);

      const practicesWithStatus = practices.map((practice) => {
        const completedSkillIds = todayLogs
          .filter((log) => log.practiceId === practice.id)
          .map((log) => log.skillId);
        return {
          ...practice,
          completedSkillIds,
          isCompleted: completedSkillIds.length > 0,
        };
      });

      res.json(practicesWithStatus);
    } catch (error) {
      console.error("Get user practices error:", error);
      res.status(500).json({ error: "Failed to get practices" });
    }
  });

  app.post("/api/user/practices/complete", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { practiceId, skillId, notes } = req.body;

      if (!skillId) {
        return res.status(400).json({ error: "skillId is required" });
      }

      const practice = await storage.getPractice(practiceId);
      if (!practice) {
        return res.status(404).json({ error: "Practice not found" });
      }

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // Create practice log with the skill context the user selected
      await storage.createPracticeLog({
        userId,
        practiceId,
        skillId,
        xpEarned: practice.xpReward,
        notes: notes || null,
      });

      // Update user XP and streak
      const today = getTodayString();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayString = yesterday.toISOString().split("T")[0];

      let newStreak = user.currentStreak;
      if (user.lastActiveDate !== today) {
        if (user.lastActiveDate === yesterdayString) {
          newStreak = user.currentStreak + 1;
        } else {
          newStreak = 1;
        }
      }

      const newXp = user.xp + practice.xpReward;
      const newLevel = calculateLevel(newXp);

      const updatedUser = await storage.updateUser(userId, {
        xp: newXp,
        level: newLevel,
        currentStreak: newStreak,
        longestStreak: Math.max(user.longestStreak, newStreak),
        lastActiveDate: today,
      });

      // Update user skill progress
      const userSkill = await storage.getUserSkill(userId, skillId);
      if (userSkill) {
        await storage.updateUserSkill(userSkill.id, {
          totalXp: userSkill.totalXp + practice.xpReward,
          practicesCompleted: userSkill.practicesCompleted + 1,
        });
      }

      const { password, ...safeUser } = updatedUser!;
      res.json({
        success: true,
        xpEarned: practice.xpReward,
        user: safeUser,
      });
    } catch (error) {
      console.error("Complete practice error:", error);
      res.status(500).json({ error: "Failed to complete practice" });
    }
  });

  app.get("/api/user/achievements", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const allAchievements = await storage.getAllAchievements();
      const userAchievements = await storage.getUserAchievements(userId);

      const achievementsWithStatus = allAchievements.map((achievement) => {
        const earned = userAchievements.find((ua) => ua.achievementId === achievement.id);
        return {
          ...achievement,
          earned: !!earned,
          earnedAt: earned?.earnedAt,
        };
      });

      res.json(achievementsWithStatus);
    } catch (error) {
      console.error("Get achievements error:", error);
      res.status(500).json({ error: "Failed to get achievements" });
    }
  });

  app.patch("/api/user/profile", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { name, email } = req.body;

      if (email) {
        const existingUser = await storage.getUserByEmail(email);
        if (existingUser && existingUser.id !== userId) {
          return res.status(400).json({ error: "Email already in use" });
        }
      }

      const updatedUser = await storage.updateUser(userId, { name, email });
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password, ...safeUser } = updatedUser;
      res.json({ user: safeUser });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  app.post("/api/user/change-password", requireAuth, async (req, res) => {
    try {
      const userId = (req as any).userId;
      const { currentPassword, newPassword } = req.body;

      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      const isValid = await compare(currentPassword, user.password);
      if (!isValid) {
        return res.status(400).json({ error: "Current password is incorrect" });
      }

      const hashedPassword = await hash(newPassword, SALT_ROUNDS);
      await storage.updateUser(userId, { password: hashedPassword });

      res.json({ success: true });
    } catch (error) {
      console.error("Change password error:", error);
      res.status(500).json({ error: "Failed to change password" });
    }
  });

  // ============ ADMIN ROUTES ============

  app.get("/api/admin/stats", requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getAdminStats();
      res.json(stats);
    } catch (error) {
      console.error("Admin stats error:", error);
      res.status(500).json({ error: "Failed to get stats" });
    }
  });

  app.get("/api/admin/analytics", requireAdmin, async (req, res) => {
    try {
      const [skillStats, practiceStats, topUsers] = await Promise.all([
        storage.getSkillUsageStats(),
        storage.getPracticeUsageStats(),
        storage.getTopActiveUsers(10),
      ]);
      res.json({ skillStats, practiceStats, topUsers });
    } catch (error) {
      console.error("Admin analytics error:", error);
      res.status(500).json({ error: "Failed to get analytics" });
    }
  });

  // Admin Users
  app.get("/api/admin/users", requireAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const safeUsers = users.map(({ password, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to get users" });
    }
  });

  app.patch("/api/admin/users/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { isActive, role } = req.body;

      const updatedUser = await storage.updateUser(id, { isActive, role });
      if (!updatedUser) {
        return res.status(404).json({ error: "User not found" });
      }

      const { password, ...safeUser } = updatedUser;
      res.json(safeUser);
    } catch (error) {
      console.error("Update user error:", error);
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // Admin Skills
  app.get("/api/admin/skills", requireAdmin, async (req, res) => {
    try {
      const skills = await storage.getAllSkills();
      res.json(skills);
    } catch (error) {
      console.error("Get skills error:", error);
      res.status(500).json({ error: "Failed to get skills" });
    }
  });

  app.post("/api/admin/skills", requireAdmin, async (req, res) => {
    try {
      const data = insertSkillSchema.parse(req.body);
      const skill = await storage.createSkill(data);
      res.json(skill);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create skill error:", error);
      res.status(500).json({ error: "Failed to create skill" });
    }
  });

  app.patch("/api/admin/skills/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const skill = await storage.updateSkill(id, req.body);
      if (!skill) {
        return res.status(404).json({ error: "Skill not found" });
      }
      res.json(skill);
    } catch (error) {
      console.error("Update skill error:", error);
      res.status(500).json({ error: "Failed to update skill" });
    }
  });

  app.delete("/api/admin/skills/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteSkill(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete skill error:", error);
      res.status(500).json({ error: "Failed to delete skill" });
    }
  });

  // Admin Practices
  app.get("/api/admin/practices", requireAdmin, async (req, res) => {
    try {
      const practices = await storage.getAllPractices();
      res.json(practices);
    } catch (error) {
      console.error("Get practices error:", error);
      res.status(500).json({ error: "Failed to get practices" });
    }
  });

  app.post("/api/admin/practices", requireAdmin, async (req, res) => {
    try {
      const { skillIds, ...practiceData } = req.body;
      const data = insertMicroPracticeSchema.parse(practiceData);
      
      if (!Array.isArray(skillIds) || skillIds.length === 0) {
        return res.status(400).json({ error: "At least one skill must be selected" });
      }
      
      const practice = await storage.createPractice(data, skillIds);
      const practiceWithSkills = await storage.getPracticeWithSkills(practice.id);
      res.json(practiceWithSkills);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create practice error:", error);
      res.status(500).json({ error: "Failed to create practice" });
    }
  });

  app.patch("/api/admin/practices/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { skillIds, ...practiceData } = req.body;
      
      const practice = await storage.updatePractice(id, practiceData, skillIds);
      if (!practice) {
        return res.status(404).json({ error: "Practice not found" });
      }
      
      const practiceWithSkills = await storage.getPracticeWithSkills(practice.id);
      res.json(practiceWithSkills);
    } catch (error) {
      console.error("Update practice error:", error);
      res.status(500).json({ error: "Failed to update practice" });
    }
  });

  app.delete("/api/admin/practices/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deletePractice(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete practice error:", error);
      res.status(500).json({ error: "Failed to delete practice" });
    }
  });

  // Admin Achievements
  app.get("/api/admin/achievements", requireAdmin, async (req, res) => {
    try {
      const achievements = await storage.getAllAchievements();
      res.json(achievements);
    } catch (error) {
      console.error("Get achievements error:", error);
      res.status(500).json({ error: "Failed to get achievements" });
    }
  });

  app.post("/api/admin/achievements", requireAdmin, async (req, res) => {
    try {
      const data = insertAchievementSchema.parse(req.body);
      const achievement = await storage.createAchievement(data);
      res.json(achievement);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create achievement error:", error);
      res.status(500).json({ error: "Failed to create achievement" });
    }
  });

  app.patch("/api/admin/achievements/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const achievement = await storage.updateAchievement(id, req.body);
      if (!achievement) {
        return res.status(404).json({ error: "Achievement not found" });
      }
      res.json(achievement);
    } catch (error) {
      console.error("Update achievement error:", error);
      res.status(500).json({ error: "Failed to update achievement" });
    }
  });

  app.delete("/api/admin/achievements/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteAchievement(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete achievement error:", error);
      res.status(500).json({ error: "Failed to delete achievement" });
    }
  });

  // Admin Nudges
  app.get("/api/admin/nudges", requireAdmin, async (req, res) => {
    try {
      const nudges = await storage.getAllNudges();
      res.json(nudges);
    } catch (error) {
      console.error("Get nudges error:", error);
      res.status(500).json({ error: "Failed to get nudges" });
    }
  });

  app.post("/api/admin/nudges", requireAdmin, async (req, res) => {
    try {
      const data = insertNudgeSchema.parse(req.body);
      const nudge = await storage.createNudge(data);
      res.json(nudge);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create nudge error:", error);
      res.status(500).json({ error: "Failed to create nudge" });
    }
  });

  app.patch("/api/admin/nudges/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const nudge = await storage.updateNudge(id, req.body);
      if (!nudge) {
        return res.status(404).json({ error: "Nudge not found" });
      }
      res.json(nudge);
    } catch (error) {
      console.error("Update nudge error:", error);
      res.status(500).json({ error: "Failed to update nudge" });
    }
  });

  app.delete("/api/admin/nudges/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteNudge(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete nudge error:", error);
      res.status(500).json({ error: "Failed to delete nudge" });
    }
  });

  // Admin Resources
  app.get("/api/admin/resources", requireAdmin, async (req, res) => {
    try {
      const resources = await storage.getAllResources();
      res.json(resources);
    } catch (error) {
      console.error("Get resources error:", error);
      res.status(500).json({ error: "Failed to get resources" });
    }
  });

  app.post("/api/admin/resources", requireAdmin, async (req, res) => {
    try {
      const data = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource(data);
      res.json(resource);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors[0].message });
      }
      console.error("Create resource error:", error);
      res.status(500).json({ error: "Failed to create resource" });
    }
  });

  app.patch("/api/admin/resources/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const resource = await storage.updateResource(id, req.body);
      if (!resource) {
        return res.status(404).json({ error: "Resource not found" });
      }
      res.json(resource);
    } catch (error) {
      console.error("Update resource error:", error);
      res.status(500).json({ error: "Failed to update resource" });
    }
  });

  app.delete("/api/admin/resources/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteResource(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Delete resource error:", error);
      res.status(500).json({ error: "Failed to delete resource" });
    }
  });

  // ============ USER RESOURCES ROUTE ============

  app.get("/api/resources", requireAuth, async (req, res) => {
    try {
      const { skillId } = req.query;
      
      if (skillId && typeof skillId === "string") {
        const resources = await storage.getResourcesBySkill(skillId);
        const skill = await storage.getSkill(skillId);
        res.json({ resources, skill });
      } else {
        const resources = await storage.getActiveResources();
        res.json({ resources });
      }
    } catch (error) {
      console.error("Get resources error:", error);
      res.status(500).json({ error: "Failed to get resources" });
    }
  });

  return httpServer;
}
