-- EQ-T MySQL Database Schema
-- Run this script to create the initial database structure

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password TEXT NOT NULL,
  name VARCHAR(255) NOT NULL,
  role ENUM('admin', 'user') NOT NULL DEFAULT 'user',
  xp INT NOT NULL DEFAULT 0,
  level INT NOT NULL DEFAULT 1,
  current_streak INT NOT NULL DEFAULT 0,
  longest_streak INT NOT NULL DEFAULT 0,
  last_active_date TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  reset_token TEXT,
  reset_token_expiry TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Skills table
CREATE TABLE IF NOT EXISTS skills (
  id VARCHAR(36) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  `order` INT NOT NULL DEFAULT 0
);

-- Micro practices table
CREATE TABLE IF NOT EXISTS micro_practices (
  id VARCHAR(36) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  instructions TEXT NOT NULL,
  estimated_minutes INT NOT NULL DEFAULT 2,
  difficulty ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'beginner',
  xp_reward INT NOT NULL DEFAULT 10,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  `order` INT NOT NULL DEFAULT 0
);

-- Practice-skill junction table
CREATE TABLE IF NOT EXISTS practice_skills (
  id VARCHAR(36) PRIMARY KEY,
  practice_id VARCHAR(36) NOT NULL,
  skill_id VARCHAR(36) NOT NULL,
  FOREIGN KEY (practice_id) REFERENCES micro_practices(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- User skills (selected skills)
CREATE TABLE IF NOT EXISTS user_skills (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  skill_id VARCHAR(36) NOT NULL,
  target_practices_per_day INT NOT NULL DEFAULT 1,
  total_xp INT NOT NULL DEFAULT 0,
  practices_completed INT NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Practice logs
CREATE TABLE IF NOT EXISTS practice_logs (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  practice_id VARCHAR(36) NOT NULL,
  skill_id VARCHAR(36) NOT NULL,
  xp_earned INT NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (practice_id) REFERENCES micro_practices(id) ON DELETE CASCADE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Achievements
CREATE TABLE IF NOT EXISTS achievements (
  id VARCHAR(36) PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  requirement TEXT NOT NULL,
  xp_reward INT NOT NULL DEFAULT 50,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- User achievements
CREATE TABLE IF NOT EXISTS user_achievements (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL,
  achievement_id VARCHAR(36) NOT NULL,
  earned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (achievement_id) REFERENCES achievements(id) ON DELETE CASCADE
);

-- Nudges
CREATE TABLE IF NOT EXISTS nudges (
  id VARCHAR(36) PRIMARY KEY,
  skill_id VARCHAR(36),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  trigger_type ENUM('time_based', 'streak_reminder', 'inactivity', 'achievement') NOT NULL,
  trigger_value TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE SET NULL
);

-- Auth tokens
CREATE TABLE IF NOT EXISTS auth_tokens (
  id VARCHAR(36) PRIMARY KEY,
  token TEXT NOT NULL,
  user_id VARCHAR(36) NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Resources
CREATE TABLE IF NOT EXISTS resources (
  id VARCHAR(36) PRIMARY KEY,
  skill_id VARCHAR(36) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  type ENUM('video', 'book', 'article') NOT NULL,
  author TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  `order` INT NOT NULL DEFAULT 0,
  FOREIGN KEY (skill_id) REFERENCES skills(id) ON DELETE CASCADE
);

-- Index for faster queries
CREATE INDEX idx_practice_skills_practice ON practice_skills(practice_id);
CREATE INDEX idx_practice_skills_skill ON practice_skills(skill_id);
CREATE INDEX idx_user_skills_user ON user_skills(user_id);
CREATE INDEX idx_practice_logs_user ON practice_logs(user_id);
CREATE INDEX idx_practice_logs_skill ON practice_logs(skill_id);
CREATE INDEX idx_resources_skill ON resources(skill_id);
CREATE INDEX idx_auth_tokens_user ON auth_tokens(user_id);
