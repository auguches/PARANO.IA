import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Plus, Trash2, Lightbulb, X, ChevronDown } from 'lucide-react';
import { api } from '../utils/api';

export default function Meals() {
  const [meals, setMeals] = useState([]);
  const [suggestions, setSuggestions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [showManual, setShowManual] = useState(false);
  const [analyzing, setAnalyzing] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    loadMeals();
  }, []);

  async function loadMeals() {
    try {
      const today = new Date().toISOString().split('T')[0];
      const data = await api.getMeals({ date: today });
      setMeals(data);
    } catch { /* ok */ } finally {
      setLoading(false);
    }
  }

  async function handlePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await api.uploadMealPhoto(file);
      setAnalyzing(result);
    } catch (err) {
      alert('Error al analizar la foto: ' + err.message);
    } finally {
      setUploading(false);
      fileRef.current.value = '';
    }
  }

  async function saveMeal(mealData) {
    try {
      await api.logMeal(mealData);
      setAnalyzing(null);
      setShowManual(false);
      loadMeals();
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async function loadSuggestions() {
    setShowSuggestions(true);
    try {
      const data = await api.mealSuggestions();
      setSuggestions(data);
    } catch { /* ok */ }
  }

  async function deleteMeal(id) {
    try {
      await api.deleteMeal(id);
      setMeals(prev => prev.filter(m => m.id !== id));
    } catch { /* ok */ }
  }

  const totalCals = meals.reduce((s, m) => s + (m.calories || 0), 0);
  const totalProtein = meals.reduce((s, m) => s + (m.protein || 0), 0);

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Comidas de hoy 🍽️</h2>
        <p className="text-gray-500 text-sm mt-1">
          {totalCals > 0 ? `${totalCals} kcal | ${totalProtein}g proteína` : 'Registra lo que comes'}
        </p>
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <input type="file" ref={fileRef} accept="image/*" capture="environment" className="hidden" onChange={handlePhoto} />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
        >
          <Camera size={18} />
          {uploading ? 'Analizando...' : 'Foto de comida 📸'}
        </button>
        <button
          onClick={() => setShowManual(true)}
          className="px-4 py-3 rounded-xl border border-gray-800 text-gray-300 hover:border-neon-purple/50 transition-all"
        >
          <Plus size={18} />
        </button>
        <button
          onClick={loadSuggestions}
          className="px-4 py-3 rounded-xl border border-gray-800 text-gray-300 hover:border-neon-orange/50 transition-all"
        >
          <Lightbulb size={18} />
        </button>
      </div>

      {/* Analysis result */}
      <AnimatePresence>
        {analyzing && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass rounded-2xl p-5 space-y-4"
          >
            <div className="flex justify-between items-start">
              <h3 className="font-bold text-lg">📸 Análisis de tu comida</h3>
              <button onClick={() => setAnalyzing(null)} className="text-gray-500"><X size={18} /></button>
            </div>

            {analyzing.analysis && !analyzing.analysis.raw && (
              <>
                <div className="text-xl font-bold">{analyzing.analysis.name}</div>
                <div className="grid grid-cols-3 gap-2">
                  <MiniStat label="Calorías" value={analyzing.analysis.calories} unit="kcal" />
                  <MiniStat label="Proteína" value={analyzing.analysis.macros?.protein} unit="g" />
                  <MiniStat label="Carbos" value={analyzing.analysis.macros?.carbs} unit="g" />
                </div>
                {analyzing.analysis.healthScore && (
                  <div className="text-sm">
                    ❤️ Score de salud: <span className="font-bold text-neon-green">{analyzing.analysis.healthScore}/10</span>
                  </div>
                )}
                {analyzing.analysis.fitComment && (
                  <div className="text-sm text-gray-300 italic">{analyzing.analysis.fitComment}</div>
                )}
                {analyzing.analysis.tips?.length > 0 && (
                  <div className="text-sm space-y-1">
                    <div className="font-semibold text-gray-400">💡 Tips:</div>
                    {analyzing.analysis.tips.map((t, i) => <div key={i} className="text-gray-400">• {t}</div>)}
                  </div>
                )}
              </>
            )}

            {analyzing.analysis?.raw && (
              <div className="text-sm text-gray-300 whitespace-pre-wrap">{analyzing.analysis.raw}</div>
            )}

            <button
              onClick={() => saveMeal({
                name: analyzing.analysis?.name || 'Comida',
                calories: analyzing.analysis?.calories || 0,
                macros: analyzing.analysis?.macros || {},
                photo_url: analyzing.photo_url,
                ai_analysis: analyzing.raw_analysis
              })}
              className="btn-primary w-full text-sm"
            >
              Guardar comida ✅
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Manual add */}
      <AnimatePresence>
        {showManual && (
          <ManualMealForm
            onSave={saveMeal}
            onClose={() => setShowManual(false)}
          />
        )}
      </AnimatePresence>

      {/* Suggestions */}
      <AnimatePresence>
        {showSuggestions && suggestions && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass rounded-2xl p-5 space-y-4"
          >
            <div className="flex justify-between items-start">
              <h3 className="font-bold">💡 Sugerencias para ti</h3>
              <button onClick={() => setShowSuggestions(false)} className="text-gray-500"><X size={18} /></button>
            </div>

            {suggestions.meals?.map((m, i) => (
              <div key={i} className="bg-dark-200 rounded-xl p-3">
                <div className="font-semibold text-sm">{m.name}</div>
                <div className="text-xs text-gray-400 mt-1">{m.description}</div>
                {m.whyYoullLoveIt && (
                  <div className="text-xs text-neon-purple mt-1">💜 {m.whyYoullLoveIt}</div>
                )}
                <div className="text-xs text-gray-500 mt-1">
                  🔥 {m.calories} kcal | P: {m.macros?.protein}g
                </div>
              </div>
            ))}

            {suggestions.nutritionHack && (
              <div className="text-sm text-gray-300">
                🧬 <strong>Hack del día:</strong> {suggestions.nutritionHack}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Meals list */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider">
          Registros de hoy
        </h3>
        {loading && <div className="text-gray-500 text-sm animate-pulse">Cargando...</div>}
        {!loading && meals.length === 0 && (
          <div className="text-center py-8 text-gray-600 text-sm">
            No has registrado nada hoy. ¡Mándame una foto! 📸
          </div>
        )}
        {meals.map((meal) => (
          <motion.div
            key={meal.id}
            layout
            className="glass rounded-2xl p-4 flex items-center gap-3"
          >
            <div className="flex-1">
              <div className="font-semibold text-sm">{meal.name}</div>
              <div className="text-xs text-gray-500 mt-0.5">
                🔥 {meal.calories || '?'} kcal
                {meal.protein ? ` | 💪 ${meal.protein}g prot` : ''}
              </div>
            </div>
            <button
              onClick={() => deleteMeal(meal.id)}
              className="p-2 text-gray-600 hover:text-red-400 transition-colors"
            >
              <Trash2 size={16} />
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function MiniStat({ label, value, unit }) {
  return (
    <div className="bg-dark-200 rounded-xl p-3 text-center">
      <div className="text-lg font-bold">{value || '?'}<span className="text-xs text-gray-500 ml-0.5">{unit}</span></div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}

function ManualMealForm({ onSave, onClose }) {
  const [name, setName] = useState('');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="glass rounded-2xl p-5 space-y-4"
    >
      <div className="flex justify-between items-center">
        <h3 className="font-bold">Agregar comida manual</h3>
        <button onClick={onClose} className="text-gray-500"><X size={18} /></button>
      </div>
      <input
        type="text"
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="¿Qué comiste?"
        className="w-full px-4 py-3 rounded-xl bg-dark-200 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
      />
      <div className="grid grid-cols-2 gap-3">
        <input
          type="number"
          value={calories}
          onChange={e => setCalories(e.target.value)}
          placeholder="Calorías"
          className="px-4 py-3 rounded-xl bg-dark-200 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
        />
        <input
          type="number"
          value={protein}
          onChange={e => setProtein(e.target.value)}
          placeholder="Proteína (g)"
          className="px-4 py-3 rounded-xl bg-dark-200 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
        />
      </div>
      <button
        onClick={() => onSave({
          name: name || 'Comida',
          calories: Number(calories) || 0,
          macros: { protein: Number(protein) || 0 }
        })}
        disabled={!name}
        className="btn-primary w-full text-sm disabled:opacity-30"
      >
        Guardar ✅
      </button>
    </motion.div>
  );
}
