import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { chatWithGemini } from '../services/gemini.js';

const router = Router();

// Get chat history
router.get('/history', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: true })
      .limit(50);

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send message
router.post('/send', requireAuth, async (req, res) => {
  try {
    const { message } = req.body;
    const userId = req.user.id;

    // Get user profile for context
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // Get recent messages for context
    const { data: recentMessages } = await supabase
      .from('chat_messages')
      .select('role, content')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    const history = (recentMessages || []).reverse();

    // Save user message
    await supabase.from('chat_messages').insert({
      user_id: userId,
      role: 'user',
      content: message
    });

    // Get AI response
    const allMessages = [...history, { role: 'user', content: message }];
    const aiResponse = await chatWithGemini(allMessages, profile);

    // Save AI response
    await supabase.from('chat_messages').insert({
      user_id: userId,
      role: 'assistant',
      content: aiResponse
    });

    res.json({ response: aiResponse });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Clear chat history
router.delete('/clear', requireAuth, async (req, res) => {
  await supabase
    .from('chat_messages')
    .delete()
    .eq('user_id', req.user.id);

  res.json({ ok: true });
});

export default router;
