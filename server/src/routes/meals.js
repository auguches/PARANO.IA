import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { generateMealSuggestions } from '../services/gemini.js';

const router = Router();

// Log a meal
router.post('/', requireAuth, async (req, res) => {
  try {
    const { name, description, calories, macros, photo_url, ai_analysis } = req.body;

    const { data, error } = await supabase
      .from('meals')
      .insert({
        user_id: req.user.id,
        name,
        description,
        calories,
        protein: macros?.protein,
        carbs: macros?.carbs,
        fat: macros?.fat,
        photo_url,
        ai_analysis
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get meals (today or date range)
router.get('/', requireAuth, async (req, res) => {
  try {
    const { date, from, to } = req.query;
    let query = supabase
      .from('meals')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (date) {
      query = query
        .gte('created_at', `${date}T00:00:00`)
        .lt('created_at', `${date}T23:59:59`);
    } else if (from && to) {
      query = query
        .gte('created_at', `${from}T00:00:00`)
        .lte('created_at', `${to}T23:59:59`);
    } else {
      query = query.limit(20);
    }

    const { data, error } = await query;
    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get meal suggestions
router.get('/suggestions', requireAuth, async (req, res) => {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    const { data: recentMeals } = await supabase
      .from('meals')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    const suggestions = await generateMealSuggestions(profile, recentMeals || []);
    res.json(suggestions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a meal
router.delete('/:id', requireAuth, async (req, res) => {
  const { error } = await supabase
    .from('meals')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.user.id);

  if (error) return res.status(400).json({ error: error.message });
  res.json({ ok: true });
});

export default router;
