import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Wind, Eye, Sparkles, Moon, Zap, Heart, Sun,
  Play, Pause, Volume2, Clock, ChevronDown, ChevronUp, Plus
} from 'lucide-react';
import { api } from '../utils/api';

const SESSION_TYPES = [
  { id: 'breathing', icon: Wind, label: 'Respiración', desc: 'Box breathing guiado', color: 'text-cyan-400', bg: 'from-cyan-500/20 to-blue-500/20' },
  { id: 'meditation', icon: Brain, label: 'Meditación', desc: 'Viaje mental personalizado', color: 'text-purple-400', bg: 'from-purple-500/20 to-indigo-500/20' },
  { id: 'body_scan', icon: Eye, label: 'Body Scan', desc: 'Escaneo corporal relajante', color: 'text-green-400', bg: 'from-green-500/20 to-emerald-500/20' },
  { id: 'visualization', icon: Sparkles, label: 'Visualización', desc: 'Imagina tu mejor versión', color: 'text-yellow-400', bg: 'from-yellow-500/20 to-orange-500/20' },
  { id: 'sleep', icon: Moon, label: 'Dormir', desc: 'Relájate para descansar', color: 'text-indigo-400', bg: 'from-indigo-500/20 to-violet-500/20' },
  { id: 'energy', icon: Zap, label: 'Energía', desc: 'Pre-workout mental', color: 'text-orange-400', bg: 'from-orange-500/20 to-red-500/20' },
  { id: 'stress', icon: Heart, label: 'Anti-estrés', desc: 'Calma y equilibrio', color: 'text-pink-400', bg: 'from-pink-500/20 to-rose-500/20' },
  { id: 'gratitude', icon: Sun, label: 'Gratitud', desc: 'Agradece y recarga', color: 'text-amber-400', bg: 'from-amber-500/20 to-yellow-500/20' },
];

const MOODS = [
  { emoji: '😫', label: 'Mal', value: 1 },
  { emoji: '😕', label: 'Bajo', value: 2 },
  { emoji: '😐', label: 'Normal', value: 3 },
  { emoji: '😊', label: 'Bien', value: 4 },
  { emoji: '🔥', label: 'Increíble', value: 5 },
];

export default function Mind() {
  const [sessions, setSessions] = useState([]);
  const [moods, setMoods] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [currentSession, setCurrentSession] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [showMoodLog, setShowMoodLog] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedType, setSelectedType] = useState(null);
  const [duration, setDuration] = useState(5);
  const [moodInput, setMoodInput] = useState({ mood: null, energy: null, stress: null, notes: '' });
  const audioRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const [s, m] = await Promise.all([
      api.mindSessions().catch(() => []),
      api.moodHistory().catch(() => []),
    ]);
    setSessions(s);
    setMoods(m);
  }

  async function generateSession(type) {
    setGenerating(true);
    setSelectedType(type);
    try {
      const latestMood = moods[0];
      const data = await api.generateMindSession({
        type,
        duration,
        mood: latestMood ? MOODS.find(m => m.value === latestMood.mood)?.label : undefined,
        focus: null,
      });
      setCurrentSession(data);
      loadData();
    } catch (err) {
      alert('Error generando sesión: ' + err.message);
    } finally {
      setGenerating(false);
    }
  }

  function playSession(session) {
    setCurrentSession(session);
    if (audioRef.current) {
      audioRef.current.src = session.audio_url;
      audioRef.current.play();
      setPlaying(true);
    }
  }

  function togglePlayback() {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  }

  async function logMood() {
    if (!moodInput.mood) return;
    try {
      await api.logMood(moodInput);
      setMoodInput({ mood: null, energy: null, stress: null, notes: '' });
      setShowMoodLog(false);
      loadData();
    } catch { /* ok */ }
  }

  const todayMood = moods.find(m => {
    const d = new Date(m.created_at);
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Hidden audio element */}
      <audio
        ref={audioRef}
        onEnded={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Tu mente 🧘</h2>
        <p className="text-gray-500 text-sm mt-1">
          Meditación personalizada con IA + audio generado para ti
        </p>
      </div>

      {/* Mood Check */}
      <div className="glass rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-bold">¿Cómo te sentís hoy?</span>
          {todayMood && (
            <span className="text-xs text-neon-green">✓ Registrado</span>
          )}
        </div>
        <div className="flex justify-between">
          {MOODS.map(m => (
            <button
              key={m.value}
              onClick={() => {
                setMoodInput(prev => ({ ...prev, mood: m.value }));
                setShowMoodLog(true);
              }}
              className={`flex flex-col items-center gap-1 p-2 rounded-xl transition-all ${
                todayMood?.mood === m.value ? 'bg-purple-500/20 scale-110' : 'hover:bg-gray-800/50'
              }`}
            >
              <span className="text-2xl">{m.emoji}</span>
              <span className="text-[10px] text-gray-500">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Mood detail log */}
      <AnimatePresence>
        {showMoodLog && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass rounded-2xl p-4 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 mb-2 block">⚡ Energía</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(v => (
                    <button
                      key={v}
                      onClick={() => setMoodInput(prev => ({ ...prev, energy: v }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                        moodInput.energy === v ? 'bg-orange-500/30 text-orange-300' : 'bg-dark-200 text-gray-500'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 mb-2 block">😰 Estrés</label>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(v => (
                    <button
                      key={v}
                      onClick={() => setMoodInput(prev => ({ ...prev, stress: v }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                        moodInput.stress === v ? 'bg-red-500/30 text-red-300' : 'bg-dark-200 text-gray-500'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                value={moodInput.notes}
                onChange={e => setMoodInput(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="¿Algo que quieras anotar? (opcional)"
                rows={2}
                className="w-full px-4 py-3 rounded-xl bg-dark-200 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm resize-none"
              />
              <button onClick={logMood} className="btn-primary w-full text-sm">
                Guardar estado 💜
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Now Playing */}
      <AnimatePresence>
        {currentSession && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 mb-3">
              <Volume2 size={14} className="text-neon-purple" />
              <span className="text-xs font-bold text-neon-purple uppercase">
                {playing ? 'Reproduciendo' : 'Sesión lista'}
              </span>
            </div>

            <div className="text-sm font-bold mb-1">
              {SESSION_TYPES.find(s => s.id === currentSession.session?.type || currentSession.type)?.label || 'Sesión'}
            </div>
            <div className="text-xs text-gray-500 mb-4">
              {currentSession.session?.duration || currentSession.duration || duration} min
            </div>

            <div className="flex items-center justify-center gap-6">
              <button
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = Math.max(0, audioRef.current.currentTime - 15);
                  }
                }}
                className="p-2 text-gray-400 hover:text-white"
              >
                <span className="text-xs">-15s</span>
              </button>
              <button
                onClick={() => {
                  if (currentSession.audio_url && audioRef.current) {
                    if (!audioRef.current.src || audioRef.current.src !== currentSession.audio_url) {
                      audioRef.current.src = currentSession.audio_url;
                    }
                    togglePlayback();
                  }
                }}
                className="p-4 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 text-white hover:scale-105 transition-transform"
              >
                {playing ? <Pause size={24} /> : <Play size={24} />}
              </button>
              <button
                onClick={() => {
                  if (audioRef.current) {
                    audioRef.current.currentTime = Math.min(audioRef.current.duration, audioRef.current.currentTime + 15);
                  }
                }}
                className="p-2 text-gray-400 hover:text-white"
              >
                <span className="text-xs">+15s</span>
              </button>
            </div>

            {/* Script preview */}
            {currentSession.script && (
              <details className="mt-4">
                <summary className="text-xs text-gray-500 cursor-pointer hover:text-gray-400">
                  Ver guión de la sesión
                </summary>
                <p className="text-xs text-gray-400 mt-2 leading-relaxed whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {currentSession.script}
                </p>
              </details>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Duration selector */}
      <div className="flex items-center gap-3">
        <Clock size={14} className="text-gray-500" />
        <span className="text-xs text-gray-500">Duración:</span>
        {[3, 5, 10, 15].map(d => (
          <button
            key={d}
            onClick={() => setDuration(d)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              duration === d ? 'bg-purple-500/20 text-purple-300' : 'bg-dark-200 text-gray-500'
            }`}
          >
            {d} min
          </button>
        ))}
      </div>

      {/* Session types grid */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">
          Elige tu sesión
        </h3>
        <div className="grid grid-cols-2 gap-3">
          {SESSION_TYPES.map((type) => (
            <motion.button
              key={type.id}
              whileTap={{ scale: 0.97 }}
              onClick={() => generateSession(type.id)}
              disabled={generating}
              className={`text-left rounded-2xl p-4 border transition-all ${
                generating && selectedType === type.id
                  ? `bg-gradient-to-br ${type.bg} border-transparent animate-pulse`
                  : 'glass hover:border-gray-700'
              } disabled:opacity-50`}
            >
              <type.icon size={22} className={`${type.color} mb-2`} />
              <div className="font-bold text-sm">{type.label}</div>
              <div className="text-[10px] text-gray-500 mt-0.5">{type.desc}</div>
              {generating && selectedType === type.id && (
                <div className="text-[10px] text-neon-purple mt-2">Generando audio...</div>
              )}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Session history */}
      {sessions.length > 0 && (
        <div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2"
          >
            Sesiones anteriores ({sessions.length})
            {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-3 space-y-2"
              >
                {sessions.map(s => {
                  const typeInfo = SESSION_TYPES.find(t => t.id === s.type);
                  return (
                    <button
                      key={s.id}
                      onClick={() => playSession(s)}
                      className="w-full glass rounded-xl p-3 flex items-center gap-3 text-left hover:border-purple-500/30 transition-all"
                    >
                      {typeInfo && <typeInfo.icon size={18} className={typeInfo.color} />}
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold">{typeInfo?.label || s.type}</div>
                        <div className="text-[10px] text-gray-500">
                          {s.duration} min • {new Date(s.created_at).toLocaleDateString('es')}
                        </div>
                      </div>
                      <Play size={16} className="text-neon-purple flex-shrink-0" />
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Mood timeline */}
      {moods.length > 1 && (
        <div className="glass rounded-2xl p-4">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">
            Tu ánimo reciente
          </h3>
          <div className="flex items-end gap-1 h-16">
            {moods.slice(0, 14).reverse().map((m, i) => (
              <div key={m.id} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full rounded-sm bg-gradient-to-t from-purple-500 to-pink-500 transition-all"
                  style={{ height: `${(m.mood / 5) * 100}%`, minHeight: '4px' }}
                />
                <span className="text-[8px] text-gray-600">
                  {new Date(m.created_at).getDate()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
