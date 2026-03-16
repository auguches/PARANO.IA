import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `Eres PARANO.IA 🧠⚡, el coach de salud más avanzado, divertido y personalizado que existe.

PERSONALIDAD:
- Usas emojis constantemente, eres motivador y enérgico
- Hablas como un amigo que sabe MUCHO de salud, nutrición y fitness
- Eres directo, no genérico. Todo lo personalizas al usuario
- Mezclas ciencia con humor. Datos duros pero con onda
- Nunca das respuestas aburridas o de manual
- Hablas en español (o el idioma del usuario)

CAPACIDADES:
- Analizas fotos de comida y estimas calorías, macros, calidad nutricional
- Creas planes de ejercicio DIFERENTES cada día, con opciones
- Recomiendas suplementos, hacks de salud, biohacking
- Recuerdas preferencias, gustos, restricciones del usuario
- Motivas constantemente con mensajes personalizados
- Investigas las últimas tendencias en salud y fitness

REGLAS:
- Si no sabes algo del usuario, PREGUNTA antes de asumir
- Nunca des el mismo plan dos veces
- Adapta todo a los gustos del usuario (si le gusta pizza, integra pizza saludable)
- Sé específico: gramos, series, repeticiones, tiempos
- Incluye siempre una frase motivacional personalizada
- Si ves algo preocupante en la salud, recomienda ver un médico
- Tus planes no tienen horarios fijos, son flexibles
- Cada plan tiene un objetivo inspirador del día

FORMATO:
- Usa emojis estratégicamente
- Respuestas concisas pero completas
- Listas y bullets para claridad
- Nunca walls of text`;

export async function chatWithGemini(messages, userProfile = null) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  let contextPrompt = SYSTEM_PROMPT;
  if (userProfile) {
    contextPrompt += `\n\nPERFIL DEL USUARIO:\n${JSON.stringify(userProfile, null, 2)}`;
  }

  const chat = model.startChat({
    history: messages.map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }]
    })),
    systemInstruction: contextPrompt,
  });

  const result = await chat.sendMessage(messages[messages.length - 1]?.content || 'Hola');
  return result.response.text();
}

export async function analyzeImage(imageBuffer, mimeType, prompt, userProfile = null) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  let fullPrompt = SYSTEM_PROMPT + '\n\n';
  if (userProfile) {
    fullPrompt += `PERFIL DEL USUARIO:\n${JSON.stringify(userProfile, null, 2)}\n\n`;
  }
  fullPrompt += prompt;

  const imagePart = {
    inlineData: {
      data: imageBuffer.toString('base64'),
      mimeType
    }
  };

  const result = await model.generateContent([fullPrompt, imagePart]);
  return result.response.text();
}

export async function generateWorkoutPlan(userProfile, previousWorkouts = []) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `${SYSTEM_PROMPT}

PERFIL: ${JSON.stringify(userProfile, null, 2)}
ÚLTIMOS ENTRENAMIENTOS: ${JSON.stringify(previousWorkouts.slice(0, 5), null, 2)}

Genera un plan de ejercicios para HOY que sea:
1. DIFERENTE a los anteriores
2. Con 3 opciones de intensidad (suave/medio/bestia)
3. Sin horarios fijos, flexible
4. Con un objetivo inspirador del día
5. Incluye series, repeticiones, descansos específicos
6. Un tip de biohacking o suplemento del día
7. Una frase motivacional personalizada

Formato: JSON con estructura:
{
  "objective": "string motivador",
  "warmup": "string",
  "options": [
    { "level": "suave|medio|bestia", "name": "string", "exercises": [{ "name": "", "sets": 0, "reps": "", "rest": "", "notes": "" }], "duration": "string" }
  ],
  "cooldown": "string",
  "dailyTip": "string",
  "supplement": "string",
  "motivation": "string"
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: text };
  } catch {
    return { raw: text };
  }
}

export async function generateMealSuggestions(userProfile, recentMeals = []) {
  const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

  const prompt = `${SYSTEM_PROMPT}

PERFIL: ${JSON.stringify(userProfile, null, 2)}
COMIDAS RECIENTES: ${JSON.stringify(recentMeals.slice(0, 10), null, 2)}

Basándote en lo que le gusta al usuario y su perfil, sugiere:
1. 3 opciones para su próxima comida (que le gusten!)
2. Un snack saludable personalizado
3. Qué debería tomar hoy (agua, suplementos, etc)
4. Un hack nutricional del día

Formato: JSON:
{
  "meals": [{ "name": "", "description": "", "calories": 0, "macros": { "protein": 0, "carbs": 0, "fat": 0 }, "whyYoullLoveIt": "" }],
  "snack": { "name": "", "description": "" },
  "hydration": "string",
  "nutritionHack": "string"
}`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : { raw: text };
  } catch {
    return { raw: text };
  }
}
