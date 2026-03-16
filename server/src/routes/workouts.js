import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { generateWorkoutPlan } from '../services/gemini.js';

const router = Router();

// Generate today's workout plan
router.get('/plan', requireAuth, async (req, res) => {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    const { data: previousWorkouts } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(7);

    const plan = await generateWorkoutPlan(profile, previousWorkouts || []);
    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Log a completed workout
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, type, level, exercises, duration, notes, photo_url } = req.body;

    const { data, error } = await supabase
      .from('workouts')
      .insert({
        user_id: req.user.id,
        name,
        type,
        level,
        exercises,
        duration,
        notes,
        photo_url
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get workout history
router.get('/', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get stats
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const { data: workouts } = await supabase
      .from('workouts')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    const total = workouts?.length || 0;
    const thisWeek = (workouts || []).filter(w => {
      const d = new Date(w.created_at);
      const now = new Date();
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      return d >= weekAgo;
    }).length;

    const streak = calculateStreak(workouts || []);

    res.json({ total, thisWeek, streak });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

function calculateStreak(workouts) {
  if (!workouts.length) return 0;
  let streak = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i <= 365; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(checkDate.getDate() - i);
    const dateStr = checkDate.toISOString().split('T')[0];

    const hasWorkout = workouts.some(w =>
      w.created_at.startsWith(dateStr)
    );

    if (hasWorkout) {
      streak++;
    } else if (i > 0) {
      break;
    }
  }
  return streak;
}

export default router;
