import dotenv from 'dotenv';

dotenv.config();

const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || 'pFZP5JQG7iQjIQuC4Bku'; // Lily - calm voice

/**
 * Generate a mindfulness/meditation audio using ElevenLabs TTS
 * Returns a Buffer with MP3 audio
 */
export async function generateMindfulnessAudio(text, voiceId = null) {
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${voiceId || ELEVENLABS_VOICE_ID}`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.75,
          similarity_boost: 0.8,
          style: 0.4,
          use_speaker_boost: true,
        },
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`ElevenLabs error: ${err}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

/**
 * Get available voices from ElevenLabs
 */
export async function getVoices() {
  const response = await fetch('https://api.elevenlabs.io/v1/voices', {
    headers: { 'xi-api-key': ELEVENLABS_API_KEY },
  });

  if (!response.ok) throw new Error('Failed to fetch voices');
  const data = await response.json();

  // Return calm/meditation-friendly voices
  return data.voices
    .filter(v => v.labels?.use_case === 'meditation' ||
                 v.labels?.use_case === 'narration' ||
                 v.labels?.description === 'calm' ||
                 v.category === 'premade')
    .slice(0, 10)
    .map(v => ({
      id: v.voice_id,
      name: v.name,
      preview: v.preview_url,
      labels: v.labels,
    }));
}
