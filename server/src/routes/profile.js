import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';

const router = Router();

// Get profile
router.get('/', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update profile (onboarding + settings)
router.put('/', requireAuth, async (req, res) => {
  try {
    const updates = req.body;
    // Only allow safe fields
    const allowed = [
      'name', 'age', 'weight', 'height', 'gender',
      'goal', 'activity_level', 'dietary_restrictions',
      'favorite_foods', 'disliked_foods', 'health_conditions',
      'supplements', 'sleep_hours', 'stress_level',
      'equipment_available', 'experience_level',
      'onboarding_complete', 'preferences', 'avatar_url'
    ];

    const safeUpdates = {};
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        safeUpdates[key] = updates[key];
      }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get daily summary
router.get('/summary', requireAuth, async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];

    const [mealsRes, workoutsRes, profileRes] = await Promise.all([
      supabase
        .from('meals')
        .select('*')
        .eq('user_id', req.user.id)
        .gte('created_at', `${today}T00:00:00`)
        .lt('created_at', `${today}T23:59:59`),
      supabase
        .from('workouts')
        .select('*')
        .eq('user_id', req.user.id)
        .gte('created_at', `${today}T00:00:00`)
        .lt('created_at', `${today}T23:59:59`),
      supabase
        .from('profiles')
        .select('*')
        .eq('id', req.user.id)
        .single()
    ]);

    const meals = mealsRes.data || [];
    const workouts = workoutsRes.data || [];

    const totalCalories = meals.reduce((sum, m) => sum + (m.calories || 0), 0);
    const totalProtein = meals.reduce((sum, m) => sum + (m.protein || 0), 0);
    const totalCarbs = meals.reduce((sum, m) => sum + (m.carbs || 0), 0);
    const totalFat = meals.reduce((sum, m) => sum + (m.fat || 0), 0);

    res.json({
      date: today,
      meals: {
        count: meals.length,
        totalCalories,
        totalProtein,
        totalCarbs,
        totalFat
      },
      workouts: {
        count: workouts.length,
        items: workouts
      },
      profile: profileRes.data
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
