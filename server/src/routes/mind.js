import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { generateMindfulnessAudio, getVoices } from '../services/elevenlabs.js';
import { chatWithGemini } from '../services/gemini.js';

const router = Router();

// Generate a personalized mindfulness script with Gemini, then audio with ElevenLabs
router.post('/generate-session', requireAuth, async (req, res) => {
  try {
    const { type, duration = 5, mood, focus } = req.body;
    const userId = req.user.id;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    // Get recent mood entries for context
    const { data: recentMoods } = await supabase
      .from('mood_entries')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5);

    const sessionTypes = {
      breathing: 'ejercicio de respiración guiada',
      meditation: 'meditación guiada',
      body_scan: 'body scan / escaneo corporal',
      visualization: 'visualización positiva',
      gratitude: 'meditación de gratitud',
      sleep: 'meditación para dormir',
      focus: 'meditación de enfoque y concentración',
      stress: 'meditación para aliviar estrés y ansiedad',
      energy: 'meditación energizante para antes de entrenar',
    };

    const prompt = `Genera un guión completo para una sesión de ${sessionTypes[type] || 'meditación guiada'} de ${duration} minutos.

CONTEXTO DEL USUARIO:
- Nombre: ${profile?.name || 'el usuario'}
- Estado de ánimo actual: ${mood || 'no especificado'}
- Foco especial: ${focus || 'bienestar general'}
- Historial de ánimo reciente: ${JSON.stringify(recentMoods?.map(m => ({ mood: m.mood, notes: m.notes })) || [])}
- Objetivo de salud: ${profile?.goal || 'bienestar general'}
- Nivel de estrés: ${profile?.stress_level || 'no especificado'}
- Horas de sueño: ${profile?.sleep_hours || 'no especificado'}

INSTRUCCIONES:
- El guión debe ser PERSONAL, menciona al usuario por su nombre de vez en cuando
- Adapta el contenido a su estado emocional actual y su historial
- Incluye pausas con "..." (el TTS las respeta como silencios)
- Tono cálido, cercano, empático pero no cursi
- Si es respiración: indica inhalar, sostener, exhalar con tiempos
- Si es meditación: incluye un viaje mental personalizado
- Si es para dormir: ve bajando la energía progresivamente
- Si es para entrenar: sube la energía, visualiza el éxito
- Duración real del texto: aproximadamente ${duration * 130} palabras (130 palabras/minuto habladas)
- No uses asteriscos, markdown ni emojis - es para ser LEÍDO en voz alta
- Escríbelo en español

Responde SOLO con el guión, sin títulos ni explicaciones.`;

    // Generate script with Gemini
    const script = await chatWithGemini(
      [{ role: 'user', content: prompt }],
      profile
    );

    // Generate audio with ElevenLabs
    const audioBuffer = await generateMindfulnessAudio(script);

    // Upload to Supabase Storage
    const fileName = `mind/${userId}/${Date.now()}.mp3`;
    const { error: uploadError } = await supabase.storage
      .from('photos') // reusing photos bucket
      .upload(fileName, audioBuffer, { contentType: 'audio/mpeg' });

    if (uploadError) {
      console.warn('Storage upload failed:', uploadError.message);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('photos')
      .getPublicUrl(fileName);

    // Save session record
    const { data: session, error } = await supabase
      .from('mind_sessions')
      .insert({
        user_id: userId,
        type,
        duration,
        mood,
        focus,
        script,
        audio_url: publicUrl,
      })
      .select()
      .single();

    if (error) console.warn('Session save error:', error.message);

    res.json({
      script,
      audio_url: publicUrl,
      session,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get past sessions
router.get('/sessions', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('mind_sessions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Log mood entry
router.post('/mood', requireAuth, async (req, res) => {
  try {
    const { mood, energy, stress, notes } = req.body;

    const { data, error } = await supabase
      .from('mood_entries')
      .insert({
        user_id: req.user.id,
        mood, // 1-5 scale or emoji
        energy, // 1-5
        stress, // 1-5
        notes,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get mood history
router.get('/mood', requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('mood_entries')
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

// Get available voices
router.get('/voices', requireAuth, async (req, res) => {
  try {
    const voices = await getVoices();
    res.json(voices);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
