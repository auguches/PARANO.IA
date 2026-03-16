import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { analyzeImage } from '../services/gemini.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Solo se permiten imágenes'));
    }
  }
});

// Upload and analyze food photo
router.post('/meal', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se envió imagen' });

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    // Optimize image
    const optimized = await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'inside' })
      .jpeg({ quality: 80 })
      .toBuffer();

    // Upload to Supabase Storage
    const fileName = `meals/${req.user.id}/${Date.now()}.jpg`;
    const { error: uploadError } = await supabase.storage
      .from('photos')
      .upload(fileName, optimized, { contentType: 'image/jpeg' });

    if (uploadError) {
      console.warn('Storage upload failed:', uploadError.message);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('photos')
      .getPublicUrl(fileName);

    // Analyze with Gemini
    const analysis = await analyzeImage(
      req.file.buffer,
      req.file.mimetype,
      `Analiza esta comida en detalle:
1. ¿Qué es? Identifica cada ingrediente
2. Estimación de calorías totales
3. Macros aproximados (proteína, carbohidratos, grasa en gramos)
4. Score de salud 1-10
5. Tips para hacerla más saludable sin perder sabor
6. ¿Cómo encaja con los objetivos del usuario?

Responde en JSON:
{
  "name": "nombre de la comida",
  "ingredients": ["..."],
  "calories": 0,
  "macros": { "protein": 0, "carbs": 0, "fat": 0 },
  "healthScore": 0,
  "tips": ["..."],
  "fitComment": "string motivador sobre cómo encaja con sus objetivos"
}`,
      profile
    );

    let parsed;
    try {
      const jsonMatch = analysis.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      parsed = null;
    }

    res.json({
      photo_url: publicUrl,
      analysis: parsed || { raw: analysis },
      raw_analysis: analysis
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Upload and analyze workout photo
router.post('/workout', requireAuth, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No se envió imagen' });

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    // Optimize
    const optimized = await sharp(req.file.buffer)
      .resize(800, 800, { fit: 'inside' })
      .jpeg({ quality: 80 })
      .toBuffer();

    const fileName = `workouts/${req.user.id}/${Date.now()}.jpg`;
    await supabase.storage
      .from('photos')
      .upload(fileName, optimized, { contentType: 'image/jpeg' });

    const { data: { publicUrl } } = supabase.storage
      .from('photos')
      .getPublicUrl(fileName);

    const analysis = await analyzeImage(
      req.file.buffer,
      req.file.mimetype,
      `Analiza esta foto de entrenamiento/ejercicio:
1. ¿Qué ejercicio se está haciendo?
2. ¿La forma/técnica es correcta?
3. Tips de mejora
4. Estimación de calorías quemadas
5. Comentario motivacional

Responde en JSON:
{
  "exercise": "nombre",
  "formScore": 0,
  "formTips": ["..."],
  "caloriesBurned": 0,
  "motivation": "string"
}`,
      profile
    );

    let parsed;
    try {
      const jsonMatch = analysis.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      parsed = null;
    }

    res.json({
      photo_url: publicUrl,
      analysis: parsed || { raw: analysis },
      raw_analysis: analysis
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
