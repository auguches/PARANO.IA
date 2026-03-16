import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Trophy, Star, Zap, Lock, Check, Camera, Sparkles,
  ChevronDown, ChevronUp, Target, Gift, Compass, Scroll
} from 'lucide-react';
import { api } from '../utils/api';

const CATEGORY_INFO = {
  collect: { emoji: '🃏', label: 'Colección', color: 'text-yellow-400', bg: 'from-yellow-500/20 to-amber-500/20' },
  fitness: { emoji: '💪', label: 'Fitness', color: 'text-green-400', bg: 'from-green-500/20 to-emerald-500/20' },
  nutrition: { emoji: '🥗', label: 'Nutrición', color: 'text-orange-400', bg: 'from-orange-500/20 to-red-500/20' },
  mystery: { emoji: '🔮', label: 'Misterio', color: 'text-purple-400', bg: 'from-purple-500/20 to-violet-500/20' },
};

const DIFFICULTY_INFO = {
  easy: { label: 'Fácil', color: 'text-green-400', stars: 1 },
  medium: { label: 'Medio', color: 'text-yellow-400', stars: 2 },
  hard: { label: 'Difícil', color: 'text-red-400', stars: 3 },
};

export default function Quests() {
  const [quests, setQuests] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedQuest, setExpandedQuest] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [filter, setFilter] = useState('all');
  const [showBadges, setShowBadges] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [q, s] = await Promise.all([
        api.getQuests(),
        api.questStats(),
      ]);
      setQuests(q);
      setStats(s);
    } catch { /* ok */ } finally {
      setLoading(false);
    }
  }

  async function completeQuest(questId) {
    try {
      await api.completeQuest(questId, {
        notes: 'Completada desde la app',
      });
      setCompleting(null);
      setExpandedQuest(null);
      loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async function completeWithPhoto(questId, file) {
    try {
      // Upload photo first
      const uploadResult = await api.uploadWorkoutPhoto(file);
      await api.completeQuest(questId, {
        photo_url: uploadResult.photo_url,
        notes: 'Completada con foto',
      });
      setCompleting(null);
      setExpandedQuest(null);
      loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async function generateMystery() {
    setGenerating(true);
    try {
      await api.generateMysteryQuest();
      loadData();
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setGenerating(false);
    }
  }

  const filteredQuests = quests.filter(q => {
    if (filter === 'all') return true;
    if (filter === 'completed') return q.completed;
    if (filter === 'active') return !q.completed;
    return q.category === filter;
  });

  const level = stats?.level || 1;
  const totalXp = stats?.totalXp || 0;
  const xpToNext = stats?.xpToNext || 500;
  const xpProgress = ((500 - xpToNext) / 500) * 100;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Compass size={32} className="text-neon-purple animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Cargando misiones...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileRef}
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.[0] && completing) {
            completeWithPhoto(completing, e.target.files[0]);
          }
        }}
      />

      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Misiones 🗺️</h2>
        <p className="text-gray-500 text-sm mt-1">
          Aventuras reales en Buenos Aires. Coleccioná, explorá, ganate rewards.
        </p>
      </div>

      {/* XP & Level */}
      <div className="glass rounded-2xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <span className="text-xl font-black">{level}</span>
            </div>
            <div>
              <div className="font-bold">Nivel {level}</div>
              <div className="text-xs text-gray-500">{totalXp} XP total</div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-gray-500">{stats?.questsCompleted || 0} completadas</div>
            <div className="text-xs text-neon-purple">{xpToNext} XP para nivel {level + 1}</div>
          </div>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${xpProgress}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
          />
        </div>
      </div>

      {/* Badges */}
      {stats?.badges?.length > 0 && (
        <div>
          <button
            onClick={() => setShowBadges(!showBadges)}
            className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2"
          >
            <Trophy size={14} /> Badges ({stats.badges.length})
            {showBadges ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <AnimatePresence>
            {showBadges && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-3"
              >
                <div className="flex flex-wrap gap-2">
                  {stats.badges.map((badge, i) => (
                    <motion.div
                      key={i}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: i * 0.05 }}
                      className="glass px-3 py-2 rounded-xl text-xs"
                    >
                      {badge}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Generate mystery quest */}
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={generateMystery}
        disabled={generating}
        className="w-full glass rounded-2xl p-4 flex items-center gap-4 hover:border-purple-500/30 transition-all disabled:opacity-50"
      >
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/30 to-pink-500/30 flex items-center justify-center">
          {generating ? (
            <Sparkles size={22} className="text-neon-purple animate-spin" />
          ) : (
            <Scroll size={22} className="text-neon-purple" />
          )}
        </div>
        <div className="flex-1 text-left">
          <div className="font-semibold">
            {generating ? 'Generando misión misteriosa...' : 'Generar misión misteriosa 🔮'}
          </div>
          <div className="text-xs text-gray-500">La IA crea una aventura única para vos</div>
        </div>
      </motion.button>

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {[
          { id: 'all', label: '🌍 Todas' },
          { id: 'active', label: '⚡ Activas' },
          { id: 'collect', label: '🃏 Colección' },
          { id: 'fitness', label: '💪 Fitness' },
          { id: 'nutrition', label: '🥗 Nutrición' },
          { id: 'mystery', label: '🔮 Misterio' },
          { id: 'completed', label: '✅ Hechas' },
        ].map(f => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              filter === f.id
                ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                : 'glass text-gray-500'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Quest list */}
      <div className="space-y-3">
        {filteredQuests.length === 0 && (
          <div className="text-center py-8 text-gray-600 text-sm">
            No hay misiones en esta categoría. Generá una nueva! 🔮
          </div>
        )}

        {filteredQuests.map((quest, qi) => {
          const cat = CATEGORY_INFO[quest.category] || CATEGORY_INFO.mystery;
          const diff = DIFFICULTY_INFO[quest.difficulty] || DIFFICULTY_INFO.easy;
          const isExpanded = expandedQuest === quest.id;

          return (
            <motion.div
              key={quest.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: qi * 0.03 }}
            >
              <button
                onClick={() => setExpandedQuest(isExpanded ? null : quest.id)}
                className={`w-full text-left rounded-2xl p-4 border transition-all ${
                  quest.completed
                    ? 'glass opacity-60'
                    : `bg-gradient-to-br ${cat.bg} border-transparent hover:border-white/10`
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl mt-0.5">
                    {quest.completed ? '✅' : cat.emoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold text-sm ${quest.completed ? 'line-through' : ''}`}>
                      {quest.title}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] text-gray-500 flex items-center gap-1">
                        <MapPin size={10} /> {quest.zone}
                      </span>
                      <span className={`text-[10px] ${diff.color}`}>
                        {'⭐'.repeat(diff.stars)}
                      </span>
                      <span className="text-[10px] text-neon-purple font-bold">
                        +{quest.xp} XP
                      </span>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp size={16} className="text-gray-500" /> : <ChevronDown size={16} className="text-gray-500" />}
                </div>
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="glass rounded-2xl p-4 mt-2 space-y-3">
                      <p className="text-sm text-gray-300">{quest.description}</p>

                      {quest.address && (
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <MapPin size={12} /> {quest.address}
                        </div>
                      )}

                      {quest.mystery_hint && (
                        <div className="bg-purple-500/10 rounded-xl p-3 border border-purple-500/20">
                          <div className="text-[10px] font-bold text-purple-400 uppercase mb-1">🔮 Pista secreta</div>
                          <p className="text-xs text-purple-300 italic">{quest.mystery_hint}</p>
                        </div>
                      )}

                      <div className="flex items-center gap-2 text-xs">
                        <Gift size={12} className="text-neon-green" />
                        <span className="text-gray-400">Reward:</span>
                        <span className="text-neon-green font-bold">{quest.reward}</span>
                      </div>

                      {!quest.completed && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setCompleting(quest.id);
                              fileRef.current?.click();
                            }}
                            className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
                          >
                            <Camera size={16} /> Completar con foto
                          </button>
                          <button
                            onClick={() => completeQuest(quest.id)}
                            className="px-4 py-3 rounded-xl border border-gray-700 text-gray-400 hover:border-green-500/50 hover:text-green-400 transition-all text-sm"
                          >
                            <Check size={16} />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
