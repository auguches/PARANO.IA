import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Dumbbell, Flame, Target, Clock, Zap, RefreshCw, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '../utils/api';

const levelEmoji = { suave: '🌱', medio: '🔥', bestia: '🦁' };
const levelColor = {
  suave: 'from-green-500/20 to-emerald-500/20 border-green-500/30',
  medio: 'from-orange-500/20 to-yellow-500/20 border-orange-500/30',
  bestia: 'from-red-500/20 to-pink-500/20 border-red-500/30',
};

export default function Workouts() {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [expandedOption, setExpandedOption] = useState(null);
  const [completed, setCompleted] = useState(new Set());
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    loadPlan();
    loadStats();
  }, []);

  async function loadPlan() {
    setLoading(true);
    try {
      const data = await api.getWorkoutPlan();
      setPlan(data);
    } catch { /* ok */ } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    try {
      const [s, h] = await Promise.all([
        api.workoutStats().catch(() => null),
        api.getWorkouts().catch(() => [])
      ]);
      setStats(s);
      setHistory(h);
    } catch { /* ok */ }
  }

  function toggleExercise(idx) {
    setCompleted(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  async function saveWorkout() {
    if (!selectedLevel || !plan) return;
    setSaving(true);
    try {
      const option = plan.options?.find(o => o.level === selectedLevel);
      await api.logWorkout({
        name: plan.objective || 'Workout del día',
        type: selectedLevel,
        level: selectedLevel,
        exercises: option?.exercises || [],
        duration: option?.duration || '?',
        notes: plan.motivation
      });
      await loadStats();
      setCompleted(new Set());
      alert('💪 Workout guardado! Crack!');
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <RefreshCw size={32} className="text-neon-purple animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Creando tu plan único de hoy...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Stats bar */}
      {stats && (
        <div className="flex gap-3">
          <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
            <Flame size={14} className="text-neon-orange" />
            <span>{stats.streak} días racha</span>
          </div>
          <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
            <Dumbbell size={14} className="text-neon-green" />
            <span>{stats.thisWeek} esta semana</span>
          </div>
          <div className="glass rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
            <Target size={14} className="text-neon-purple" />
            <span>{stats.total} total</span>
          </div>
        </div>
      )}

      {/* Objective */}
      {plan?.objective && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-5 text-center"
        >
          <Target size={24} className="text-neon-purple mx-auto mb-2" />
          <h2 className="text-lg font-bold">{plan.objective}</h2>
          {plan.motivation && (
            <p className="text-sm text-gray-400 mt-2 italic">"{plan.motivation}"</p>
          )}
        </motion.div>
      )}

      {/* Warmup */}
      {plan?.warmup && (
        <div className="glass rounded-2xl p-4">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">🔥 Calentamiento</div>
          <p className="text-sm text-gray-300">{plan.warmup}</p>
        </div>
      )}

      {/* Options */}
      {plan?.options && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">
            Elige tu intensidad
          </h3>

          {plan.options.map((option, oi) => (
            <motion.div
              key={option.level}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: oi * 0.1 }}
            >
              <button
                onClick={() => {
                  setSelectedLevel(option.level);
                  setExpandedOption(expandedOption === oi ? null : oi);
                  setCompleted(new Set());
                }}
                className={`w-full text-left rounded-2xl p-4 border transition-all ${
                  selectedLevel === option.level
                    ? `bg-gradient-to-br ${levelColor[option.level] || levelColor.medio}`
                    : 'glass'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold">
                      {levelEmoji[option.level] || '💪'} {option.name || option.level}
                    </div>
                    <div className="text-xs text-gray-400 mt-0.5 flex items-center gap-2">
                      <Clock size={12} /> {option.duration || '?'}
                      <span>•</span>
                      {option.exercises?.length || 0} ejercicios
                    </div>
                  </div>
                  {expandedOption === oi ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </button>

              <AnimatePresence>
                {expandedOption === oi && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2 space-y-2">
                      {option.exercises?.map((ex, ei) => (
                        <motion.button
                          key={ei}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: ei * 0.05 }}
                          onClick={() => toggleExercise(ei)}
                          className={`w-full text-left bg-dark-200 rounded-xl p-3 flex items-start gap-3 transition-all ${
                            completed.has(ei) ? 'opacity-50' : ''
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center mt-0.5 transition-all ${
                            completed.has(ei) ? 'border-neon-green bg-neon-green/20' : 'border-gray-600'
                          }`}>
                            {completed.has(ei) && <Check size={12} className="text-neon-green" />}
                          </div>
                          <div className="flex-1">
                            <div className={`font-semibold text-sm ${completed.has(ei) ? 'line-through' : ''}`}>
                              {ex.name}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              {ex.sets && `${ex.sets} series`}
                              {ex.reps && ` × ${ex.reps}`}
                              {ex.rest && ` | Descanso: ${ex.rest}`}
                            </div>
                            {ex.notes && (
                              <div className="text-xs text-neon-purple/70 mt-1">💡 {ex.notes}</div>
                            )}
                          </div>
                        </motion.button>
                      ))}

                      {/* Save workout */}
                      <button
                        onClick={saveWorkout}
                        disabled={saving || completed.size === 0}
                        className="btn-primary w-full text-sm disabled:opacity-30"
                      >
                        {saving ? '⏳ Guardando...' : `Completar workout ✅ (${completed.size}/${option.exercises?.length || 0})`}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ))}
        </div>
      )}

      {/* Cooldown */}
      {plan?.cooldown && (
        <div className="glass rounded-2xl p-4">
          <div className="text-xs font-bold text-gray-500 uppercase mb-1">🧊 Vuelta a la calma</div>
          <p className="text-sm text-gray-300">{plan.cooldown}</p>
        </div>
      )}

      {/* Daily tip & supplement */}
      <div className="grid grid-cols-1 gap-3">
        {plan?.dailyTip && (
          <div className="glass rounded-2xl p-4">
            <div className="text-xs font-bold text-gray-500 uppercase mb-1">🧬 Tip del día</div>
            <p className="text-sm text-gray-300">{plan.dailyTip}</p>
          </div>
        )}
        {plan?.supplement && (
          <div className="glass rounded-2xl p-4">
            <div className="text-xs font-bold text-gray-500 uppercase mb-1">💊 Suplemento</div>
            <p className="text-sm text-gray-300">{plan.supplement}</p>
          </div>
        )}
      </div>

      {/* New plan button */}
      <button
        onClick={loadPlan}
        className="w-full py-3 rounded-xl border border-gray-800 text-gray-400 hover:text-white hover:border-neon-purple/50 transition-all text-sm flex items-center justify-center gap-2"
      >
        <RefreshCw size={16} /> Generar otro plan
      </button>

      {/* History */}
      <div>
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2"
        >
          Historial {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        <AnimatePresence>
          {showHistory && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden mt-3 space-y-2"
            >
              {history.length === 0 && (
                <p className="text-gray-600 text-sm">Aún no hay workouts. ¡Hoy es el día! 💪</p>
              )}
              {history.map(w => (
                <div key={w.id} className="glass rounded-xl p-3">
                  <div className="font-semibold text-sm">{w.name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {levelEmoji[w.level] || '💪'} {w.level} • {w.duration || '?'} •{' '}
                    {new Date(w.created_at).toLocaleDateString('es')}
                  </div>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Raw plan fallback */}
      {plan?.raw && (
        <div className="glass rounded-2xl p-5">
          <p className="text-sm text-gray-300 whitespace-pre-wrap">{plan.raw}</p>
        </div>
      )}
    </div>
  );
}
