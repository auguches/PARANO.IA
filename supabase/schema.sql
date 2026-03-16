-- Jelti Database Schema
-- Run this in your Supabase SQL Editor

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  age INTEGER,
  weight NUMERIC,
  height NUMERIC,
  gender TEXT,
  goal TEXT, -- lose_fat, gain_muscle, maintain, health, performance
  activity_level TEXT,
  dietary_restrictions TEXT,
  favorite_foods TEXT,
  disliked_foods TEXT,
  health_conditions TEXT,
  supplements TEXT,
  sleep_hours NUMERIC,
  stress_level TEXT,
  equipment_available TEXT,
  experience_level TEXT, -- beginner, intermediate, advanced, beast
  onboarding_complete BOOLEAN DEFAULT FALSE,
  preferences JSONB DEFAULT '{}',
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Meals
CREATE TABLE IF NOT EXISTS meals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT,
  description TEXT,
  calories NUMERIC DEFAULT 0,
  protein NUMERIC DEFAULT 0,
  carbs NUMERIC DEFAULT 0,
  fat NUMERIC DEFAULT 0,
  photo_url TEXT,
  ai_analysis TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Workouts
CREATE TABLE IF NOT EXISTS workouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  name TEXT,
  type TEXT,
  level TEXT,
  exercises JSONB DEFAULT '[]',
  duration TEXT,
  notes TEXT,
  photo_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mind sessions (meditation/mindfulness audio)
CREATE TABLE IF NOT EXISTS mind_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL, -- breathing, meditation, body_scan, visualization, sleep, energy, stress, gratitude
  duration INTEGER DEFAULT 5,
  mood TEXT,
  focus TEXT,
  script TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mood entries
CREATE TABLE IF NOT EXISTS mood_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  mood INTEGER CHECK (mood BETWEEN 1 AND 5),
  energy INTEGER CHECK (energy BETWEEN 1 AND 5),
  stress INTEGER CHECK (stress BETWEEN 1 AND 5),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quests (missions/adventures)
CREATE TABLE IF NOT EXISTS quests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  zone TEXT,
  address TEXT,
  lat NUMERIC,
  lng NUMERIC,
  category TEXT DEFAULT 'mystery', -- collect, fitness, nutrition, mystery
  difficulty TEXT DEFAULT 'easy', -- easy, medium, hard
  xp INTEGER DEFAULT 100,
  reward TEXT,
  mystery_hint TEXT,
  active BOOLEAN DEFAULT TRUE,
  generated BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quest completions
CREATE TABLE IF NOT EXISTS quest_completions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  quest_id UUID REFERENCES quests(id) ON DELETE CASCADE NOT NULL,
  photo_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, quest_id)
);

-- Music connections (Spotify, YouTube Music)
CREATE TABLE IF NOT EXISTS music_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('spotify', 'youtube')),
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, provider)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_chat_messages_user ON chat_messages(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_meals_user ON meals(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_workouts_user ON workouts(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_mind_sessions_user ON mind_sessions(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_mood_entries_user ON mood_entries(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_quest_completions_user ON quest_completions(user_id);

CREATE INDEX IF NOT EXISTS idx_music_connections_user ON music_connections(user_id, provider);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE meals ENABLE ROW LEVEL SECURITY;
ALTER TABLE workouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE mind_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE mood_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE quests ENABLE ROW LEVEL SECURITY;
ALTER TABLE quest_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE music_connections ENABLE ROW LEVEL SECURITY;

-- Policies (users can only access their own data)
CREATE POLICY "Users read own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users read own messages" ON chat_messages FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own messages" ON chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own messages" ON chat_messages FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users read own meals" ON meals FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own meals" ON meals FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own meals" ON meals FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users read own workouts" ON workouts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own workouts" ON workouts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own workouts" ON workouts FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users read own mind sessions" ON mind_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own mind sessions" ON mind_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own mood" ON mood_entries FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own mood" ON mood_entries FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Quests are public (everyone sees same quests)
CREATE POLICY "Anyone can read quests" ON quests FOR SELECT USING (true);
CREATE POLICY "Service can insert quests" ON quests FOR INSERT WITH CHECK (true);

CREATE POLICY "Users read own completions" ON quest_completions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own completions" ON quest_completions FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own music" ON music_connections FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own music" ON music_connections FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own music" ON music_connections FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own music" ON music_connections FOR DELETE USING (auth.uid() = user_id);

-- Storage bucket for photos
-- Run this in SQL Editor or create via Supabase dashboard:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('photos', 'photos', true);
