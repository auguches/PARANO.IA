import { Router } from 'express';
import { supabase } from '../services/supabase.js';
import { sendWelcomeEmail } from '../services/resend.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name } = req.body;

    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name }
    });

    if (error) return res.status(400).json({ error: error.message });

    // Create profile
    await supabase.from('profiles').insert({
      id: data.user.id,
      name,
      email,
      onboarding_complete: false
    });

    // Send welcome email
    try {
      await sendWelcomeEmail(email, name);
    } catch (e) {
      console.warn('Email send failed:', e.message);
    }

    // Sign in immediately
    const { data: session, error: signError } = await supabase.auth.signInWithPassword({
      email, password
    });

    if (signError) return res.status(400).json({ error: signError.message });

    res.json({ user: data.user, session: session.session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabase.auth.signInWithPassword({
      email, password
    });

    if (error) return res.status(400).json({ error: error.message });

    res.json({ user: data.user, session: data.session });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/logout', requireAuth, async (req, res) => {
  await supabase.auth.admin.signOut(req.token);
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', req.user.id)
    .single();

  res.json({ user: req.user, profile });
});

export default router;
