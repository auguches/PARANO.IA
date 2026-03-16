import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Flame, Dumbbell, Target, TrendingUp, MessageCircle, Camera, Zap, Music, Brain, Map, UtensilsCrossed } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { profile } = useAuth();
  const [summary, setSummary] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [s, st] = await Promise.all([
        api.getDailySummary().catch(() => null),
        api.workoutStats().catch(() => null)
      ]);
      setSummary(s);
      setStats(st);
    } finally {
      setLoading(false);
    }
  }

  const greeting = getGreeting(profile?.name);
  const calories = summary?.meals?.totalCalories || 0;
  const protein = summary?.meals?.totalProtein || 0;
  const workoutsToday = summary?.workouts?.count || 0;
  const streak = stats?.streak || 0;

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="text-2xl font-bold">{greeting}</h2>
        <p className="text-gray-500 text-sm mt-1">
          {getMotivation(streak, workoutsToday)}
        </p>
      </motion.div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={Flame}
          label="Calorías hoy"
          value={calories}
          unit="kcal"
          color="text-neon-orange"
          delay={0.1}
        />
        <StatCard
          icon={Zap}
          label="Proteína"
          value={protein}
          unit="g"
          color="text-neon-blue"
          delay={0.15}
        />
        <StatCard
          icon={Dumbbell}
          label="Workouts hoy"
          value={workoutsToday}
          unit=""
          color="text-neon-green"
          delay={0.2}
        />
        <StatCard
          icon={Target}
          label="Racha"
          value={streak}
          unit="días"
          color="text-neon-pink"
          delay={0.25}
        />
      </div>

      {/* Quick Actions */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">
          Acciones rápidas
        </h3>

        <Link to="/chat" className="block">
          <motion.div
            whileTap={{ scale: 0.98 }}
            className="glass rounded-2xl p-4 flex items-center gap-4 hover:border-neon-purple/30 transition-all"
          >
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <MessageCircle size={22} className="text-neon-purple" />
            </div>
            <div className="flex-1">
              <div className="font-semibold">Hablar con tu coach</div>
              <div className="text-xs text-gray-500">Pregúntame lo que quieras 💪</div>
            </div>
          </motion.div>
        </Link>

        <Link to="/meals" className="block">
          <motion.div
            whileTap={{ scale: 0.98 }}
            className="glass rounded-2xl p-4 flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-orange-500/20 flex items-center justify-center">
              <Camera size={22} className="text-neon-orange" />
            </div>
            <div className="flex-1">
              <div className="font-semibold">Registrar comida</div>
              <div className="text-xs text-gray-500">Manda foto y te analizo todo 📸</div>
            </div>
          </motion.div>
        </Link>

        <Link to="/workouts" className="block">
          <motion.div
            whileTap={{ scale: 0.98 }}
            className="glass rounded-2xl p-4 flex items-center gap-4"
          >
            <div className="w-12 h-12 rounded-xl bg-green-500/20 flex items-center justify-center">
              <Dumbbell size={22} className="text-neon-green" />
            </div>
            <div className="flex-1">
              <div className="font-semibold">Plan de hoy</div>
              <div className="text-xs text-gray-500">Nuevo plan único cada día 💪</div>
            </div>
          </motion.div>
        </Link>

        {/* Row of smaller cards */}
        <div className="grid grid-cols-3 gap-2">
          <Link to="/meals">
            <motion.div whileTap={{ scale: 0.97 }} className="glass rounded-2xl p-3 text-center">
              <UtensilsCrossed size={20} className="text-neon-orange mx-auto mb-1" />
              <div className="text-[10px] font-semibold text-gray-400">Comidas</div>
            </motion.div>
          </Link>
          <Link to="/music">
            <motion.div whileTap={{ scale: 0.97 }} className="glass rounded-2xl p-3 text-center">
              <Music size={20} className="text-neon-pink mx-auto mb-1" />
              <div className="text-[10px] font-semibold text-gray-400">Música</div>
            </motion.div>
          </Link>
          <Link to="/quests">
            <motion.div whileTap={{ scale: 0.97 }} className="glass rounded-2xl p-3 text-center">
              <Map size={20} className="text-yellow-400 mx-auto mb-1" />
              <div className="text-[10px] font-semibold text-gray-400">Misiones</div>
            </motion.div>
          </Link>
        </div>
      </div>

      {/* Daily Macros Progress */}
      {calories > 0 && (
        <div className="glass rounded-2xl p-5">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <TrendingUp size={18} className="text-neon-purple" />
            Macros del día
          </h3>
          <MacroBar label="Calorías" current={calories} target={2200} color="from-orange-500 to-red-500" unit="kcal" />
          <MacroBar label="Proteína" current={protein} target={150} color="from-blue-500 to-cyan-500" unit="g" />
          <MacroBar label="Carbos" current={summary?.meals?.totalCarbs || 0} target={250} color="from-green-500 to-emerald-500" unit="g" />
          <MacroBar label="Grasa" current={summary?.meals?.totalFat || 0} target={70} color="from-yellow-500 to-orange-500" unit="g" />
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, unit, color, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay }}
      className="glass rounded-2xl p-4"
    >
      <Icon size={18} className={`${color} mb-2`} />
      <div className="text-2xl font-bold">
        {value}<span className="text-sm font-normal text-gray-500 ml-1">{unit}</span>
      </div>
      <div className="text-xs text-gray-500">{label}</div>
    </motion.div>
  );
}

function MacroBar({ label, current, target, color, unit }) {
  const pct = Math.min((current / target) * 100, 100);
  return (
    <div className="mb-3 last:mb-0">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-gray-400">{label}</span>
        <span className="text-gray-500">{current}/{target} {unit}</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className={`h-full rounded-full bg-gradient-to-r ${color}`}
        />
      </div>
    </div>
  );
}

function getGreeting(name) {
  const hour = new Date().getHours();
  const n = name || 'crack';
  if (hour < 12) return `Buenos días, ${n} ☀️`;
  if (hour < 18) return `Buenas tardes, ${n} 🔥`;
  return `Buenas noches, ${n} 🌙`;
}

function getMotivation(streak, workoutsToday) {
  if (streak >= 7) return `🔥 ${streak} días seguidos! Eres imparable!`;
  if (workoutsToday > 0) return '💪 Ya entrenaste hoy. Crack absoluto!';
  if (streak > 0) return `⚡ Llevas ${streak} días. No rompas la racha!`;
  return '🚀 Hoy es un gran día para empezar!';
}
