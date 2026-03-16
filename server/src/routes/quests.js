import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import { chatWithGemini } from '../services/gemini.js';

const router = Router();

// ─── Seed quests (Buenos Aires themed) ───

const QUEST_TEMPLATES = [
  // Parque Rivadavia - Pokemon cards
  {
    category: 'collect',
    zone: 'Parque Rivadavia',
    address: 'Av. Rivadavia 4800, CABA',
    lat: -34.6186,
    lng: -58.4351,
    templates: [
      {
        title: '🃏 Cazador de cartas: Operación Rivadavia',
        description: 'Ve al Parque Rivadavia, encontrá un vendedor de cartas Pokémon y comprá una carta tipo Fuego para tu mazo. Sacale foto como prueba.',
        xp: 150,
        reward: '🔥 Carta Fuego desbloqueada en tu colección',
        difficulty: 'easy',
        mystery_hint: 'Dicen que en el puesto del fondo hay cartas holográficas escondidas...',
      },
      {
        title: '✨ Misión Holográfica: La carta legendaria',
        description: 'Encontrá una carta holográfica o foil en Parque Rivadavia. No importa de qué set, pero tiene que brillar. Foto obligatoria.',
        xp: 300,
        reward: '⭐ Rango de Coleccionista Nivel 2',
        difficulty: 'medium',
        mystery_hint: 'Los domingos temprano llegan las colecciones nuevas...',
      },
    ]
  },
  // Dima Games - Dados y juegos
  {
    category: 'collect',
    zone: 'Dima Games',
    address: 'Av. Corrientes 1680, CABA',
    lat: -34.6042,
    lng: -58.3917,
    templates: [
      {
        title: '🎲 Dados del destino: Misión Dima',
        description: 'Andá a Dima Games y comprá un set de dados D20. Tu próximo workout se decide con dados: el número que saques = series extra. Foto del set.',
        xp: 200,
        reward: '🎲 Dados del Destino - Modificador de workouts',
        difficulty: 'easy',
        mystery_hint: 'Preguntá por la sección de dados importados, hay gemas ocultas...',
      },
      {
        title: '🌟 Foil Hunter: Operación Dima',
        description: 'Encontrá una carta foil en Dima Games. MTG, Pokémon, Yu-Gi-Oh, lo que sea. La más brillante gana más puntos. Foto.',
        xp: 250,
        reward: '💎 Badge de Foil Hunter',
        difficulty: 'medium',
        mystery_hint: 'Los viernes llegan cajas nuevas de boosters...',
      },
    ]
  },
  // Fitness urbano
  {
    category: 'fitness',
    zone: 'Parque Las Heras',
    address: 'Av. Coronel Díaz 2100, CABA',
    lat: -34.5842,
    lng: -58.4048,
    templates: [
      {
        title: '🏃 Sprint Challenge: Las Heras',
        description: 'Corré 3 vueltas al Parque Las Heras lo más rápido posible. Mandá screenshot de tu tracker o foto en el parque sudando.',
        xp: 300,
        reward: '⚡ Badge Velocista Urbano',
        difficulty: 'hard',
        mystery_hint: 'Hay un circuito secreto que pasa por atrás del lago...',
      },
    ]
  },
  {
    category: 'fitness',
    zone: 'Bosques de Palermo',
    address: 'Av. del Libertador, Palermo, CABA',
    lat: -34.5698,
    lng: -58.4170,
    templates: [
      {
        title: '🌳 El desafío de las 100 flexiones en Palermo',
        description: 'Andá a los Bosques de Palermo, buscá una banca y hacé 100 flexiones (podés partirlas en sets). Foto de prueba.',
        xp: 400,
        reward: '💪 Badge Bestia del Bosque',
        difficulty: 'hard',
        mystery_hint: 'Cerca del Rosedal hay una zona con barras de calistenia escondidas...',
      },
      {
        title: '🧘 Meditación en el Rosedal',
        description: 'Sentate 15 minutos en el Rosedal, hacé una sesión de meditación con Jelti Mind y mandá foto del spot.',
        xp: 200,
        reward: '🧘 Badge Zen Master',
        difficulty: 'easy',
        mystery_hint: 'El banco frente a la fuente central tiene la mejor energía...',
      },
    ]
  },
  // Nutrición urbana
  {
    category: 'nutrition',
    zone: 'Barrio Chino',
    address: 'Arribeños 2100, Belgrano, CABA',
    lat: -34.5547,
    lng: -58.4507,
    templates: [
      {
        title: '🥢 Misión Superfoods: Barrio Chino',
        description: 'Ve al Barrio Chino y comprá un superfood que nunca hayas probado (matcha real, goji berries, kimchi). Foto del hallazgo.',
        xp: 200,
        reward: '🧬 Badge Biohacker Nutricional',
        difficulty: 'easy',
        mystery_hint: 'En el tercer local a la izquierda venden matcha ceremonial japonés auténtico...',
      },
    ]
  },
  {
    category: 'nutrition',
    zone: 'Feria de San Telmo',
    address: 'Defensa 1100, San Telmo, CABA',
    lat: -34.6220,
    lng: -58.3724,
    templates: [
      {
        title: '🍯 La miel secreta de San Telmo',
        description: 'Encontrá un puesto de miel orgánica en la Feria de San Telmo. Comprá un frasco y sumalo a tu plan nutricional. Foto.',
        xp: 150,
        reward: '🍯 Ingrediente Secreto desbloqueado',
        difficulty: 'easy',
        mystery_hint: 'Los domingos, en Defensa al 800, hay un apicultor que trae miel de eucalipto...',
      },
    ]
  },
  // Mystery / exploración
  {
    category: 'mystery',
    zone: 'Librería El Ateneo Grand Splendid',
    address: 'Av. Santa Fe 1860, Recoleta, CABA',
    lat: -34.5956,
    lng: -58.3949,
    templates: [
      {
        title: '📖 El libro prohibido del biohacker',
        description: 'Andá a El Ateneo Grand Splendid. Encontrá un libro sobre salud, biohacking o nutrición que te llame la atención. Sacale foto a la portada y a tu párrafo favorito.',
        xp: 250,
        reward: '📚 Badge Cerebro Expandido + Conocimiento nuevo',
        difficulty: 'medium',
        mystery_hint: 'En el segundo piso, sección ciencias, hay joyas escondidas sobre ayuno intermitente...',
      },
    ]
  },
];

// Get available quests for the user
router.get('/', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    // Get completed quest IDs
    const { data: completed } = await supabase
      .from('quest_completions')
      .select('quest_id')
      .eq('user_id', userId);

    const completedIds = new Set((completed || []).map(c => c.quest_id));

    // Get active quests from DB
    let { data: quests } = await supabase
      .from('quests')
      .select('*')
      .eq('active', true)
      .order('created_at', { ascending: false });

    // If no quests exist, seed them
    if (!quests || quests.length === 0) {
      quests = await seedQuests();
    }

    // Mark which are completed
    const enriched = (quests || []).map(q => ({
      ...q,
      completed: completedIds.has(q.id),
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user's quest stats (XP, level, badges)
router.get('/stats', requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: completions } = await supabase
      .from('quest_completions')
      .select('*, quests(*)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    const totalXp = (completions || []).reduce((sum, c) => sum + (c.quests?.xp || 0), 0);
    const level = Math.floor(totalXp / 500) + 1;
    const xpToNext = 500 - (totalXp % 500);
    const badges = (completions || []).map(c => c.quests?.reward).filter(Boolean);

    res.json({
      totalXp,
      level,
      xpToNext,
      questsCompleted: (completions || []).length,
      badges,
      recentCompletions: (completions || []).slice(0, 5),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Complete a quest
router.post('/:questId/complete', requireAuth, async (req, res) => {
  try {
    const { questId } = req.params;
    const { photo_url, notes } = req.body;
    const userId = req.user.id;

    // Check not already completed
    const { data: existing } = await supabase
      .from('quest_completions')
      .select('id')
      .eq('user_id', userId)
      .eq('quest_id', questId)
      .single();

    if (existing) {
      return res.status(400).json({ error: 'Quest ya completada!' });
    }

    const { data, error } = await supabase
      .from('quest_completions')
      .insert({
        user_id: userId,
        quest_id: questId,
        photo_url,
        notes,
      })
      .select('*, quests(*)')
      .single();

    if (error) return res.status(400).json({ error: error.message });

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate a new mystery quest with AI
router.post('/generate-mystery', requireAuth, async (req, res) => {
  try {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', req.user.id)
      .single();

    const { data: completions } = await supabase
      .from('quest_completions')
      .select('*, quests(*)')
      .eq('user_id', req.user.id)
      .limit(10);

    const prompt = `Genera una QUEST misteriosa y divertida para el usuario en Buenos Aires, Argentina.

PERFIL: ${JSON.stringify(profile, null, 2)}
QUESTS COMPLETADAS: ${JSON.stringify((completions || []).map(c => c.quests?.title) || [])}

La quest debe:
1. Ser un desafío REAL que se pueda hacer en Buenos Aires (CABA)
2. Mezclar salud/fitness con diversión/coleccionismo/exploración
3. Tener un elemento de MISTERIO o descubrimiento
4. Ser específica con ubicación real (nombre del lugar, dirección)
5. Incluir una pista misteriosa
6. Dar XP entre 100-500 según dificultad
7. Incluir un reward/badge divertido con emoji

Formato JSON:
{
  "title": "emoji + título épico",
  "description": "qué hacer, dónde ir, qué buscar",
  "zone": "nombre del lugar",
  "address": "dirección real en CABA",
  "category": "mystery|fitness|nutrition|collect",
  "difficulty": "easy|medium|hard",
  "xp": 200,
  "reward": "emoji + nombre del badge",
  "mystery_hint": "pista misteriosa..."
}`;

    const response = await chatWithGemini(
      [{ role: 'user', content: prompt }],
      profile
    );

    let quest;
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      quest = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      quest = null;
    }

    if (!quest) {
      return res.status(500).json({ error: 'No se pudo generar la quest' });
    }

    // Save to DB
    const { data, error } = await supabase
      .from('quests')
      .insert({
        ...quest,
        active: true,
        generated: true,
      })
      .select()
      .single();

    if (error) return res.status(400).json({ error: error.message });

    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Seed initial quests from templates
async function seedQuests() {
  const quests = [];

  for (const location of QUEST_TEMPLATES) {
    for (const tmpl of location.templates) {
      quests.push({
        title: tmpl.title,
        description: tmpl.description,
        zone: location.zone,
        address: location.address,
        lat: location.lat,
        lng: location.lng,
        category: location.category,
        difficulty: tmpl.difficulty,
        xp: tmpl.xp,
        reward: tmpl.reward,
        mystery_hint: tmpl.mystery_hint,
        active: true,
        generated: false,
      });
    }
  }

  const { data, error } = await supabase
    .from('quests')
    .insert(quests)
    .select();

  if (error) {
    console.warn('Seed quests error:', error.message);
    return [];
  }

  return data;
}

export default router;
