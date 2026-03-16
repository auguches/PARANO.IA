import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const steps = [
  {
    title: '¿Cuál es tu objetivo? 🎯',
    subtitle: 'Esto nos ayuda a personalizar todo para ti',
    field: 'goal',
    type: 'select',
    options: [
      { value: 'lose_fat', label: '🔥 Perder grasa', desc: 'Definir, marcar, bajar %' },
      { value: 'gain_muscle', label: '💪 Ganar músculo', desc: 'Crecer, volumen, fuerza' },
      { value: 'maintain', label: '⚖️ Mantenerme', desc: 'Estoy bien, quiero seguir así' },
      { value: 'health', label: '🧬 Salud general', desc: 'Energía, bienestar, longevidad' },
      { value: 'performance', label: '⚡ Rendimiento', desc: 'Atleta, deporte, competir' },
    ]
  },
  {
    title: 'Datos básicos 📊',
    subtitle: 'Para calcular tus necesidades',
    field: 'basics',
    type: 'multi',
    fields: [
      { key: 'age', label: 'Edad', type: 'number', placeholder: '25' },
      { key: 'weight', label: 'Peso (kg)', type: 'number', placeholder: '75' },
      { key: 'height', label: 'Altura (cm)', type: 'number', placeholder: '175' },
      { key: 'gender', label: 'Género', type: 'select', options: [
        { value: 'male', label: 'Masculino' },
        { value: 'female', label: 'Femenino' },
        { value: 'other', label: 'Otro/Prefiero no decir' },
      ]},
    ]
  },
  {
    title: '¿Qué nivel tienes? 🏋️',
    subtitle: 'No hay nivel malo, todos empezamos en algún lado',
    field: 'experience_level',
    type: 'select',
    options: [
      { value: 'beginner', label: '🌱 Principiante', desc: 'Menos de 6 meses entrenando' },
      { value: 'intermediate', label: '🌿 Intermedio', desc: '6 meses a 2 años' },
      { value: 'advanced', label: '🌳 Avanzado', desc: 'Más de 2 años consistente' },
      { value: 'beast', label: '🦁 Bestia', desc: '5+ años, esto es mi vida' },
    ]
  },
  {
    title: '¿Qué te gusta comer? 🍕',
    subtitle: 'Sé honesto, no voy a juzgar 😏',
    field: 'favorite_foods',
    type: 'text',
    placeholder: 'Pizza, tacos, sushi, pasta, pollo, arroz...',
    multiline: true
  },
  {
    title: '¿Algo que NO comes? 🚫',
    subtitle: 'Alergias, restricciones o cosas que no te gustan',
    field: 'dietary_restrictions',
    type: 'text',
    placeholder: 'Vegetariano, sin gluten, no como mariscos...',
    multiline: true
  },
  {
    title: '¿Qué equipo tienes? 🏠',
    subtitle: '¿Gym, casa, nada? Todo vale',
    field: 'equipment_available',
    type: 'select',
    options: [
      { value: 'full_gym', label: '🏋️ Gym completo', desc: 'Máquinas, barras, todo' },
      { value: 'home_basic', label: '🏠 Casa con algo', desc: 'Mancuernas, ligas, banca' },
      { value: 'bodyweight', label: '🤸 Solo mi cuerpo', desc: 'Calistenia y creatividad' },
      { value: 'outdoor', label: '🌳 Al aire libre', desc: 'Parque, correr, naturaleza' },
    ]
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { refreshProfile } = useAuth();

  const current = steps[step];
  const isLast = step === steps.length - 1;

  function updateField(key, value) {
    setData(prev => ({ ...prev, [key]: value }));
  }

  async function handleFinish() {
    setLoading(true);
    try {
      await api.updateProfile({
        ...data,
        onboarding_complete: true
      });
      await refreshProfile();
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  function canAdvance() {
    if (current.type === 'multi') {
      return current.fields.every(f => data[f.key]);
    }
    return !!data[current.field];
  }

  return (
    <div className="min-h-screen bg-dark-500 flex flex-col px-6 py-8">
      {/* Progress */}
      <div className="flex gap-1.5 mb-8">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all ${
              i <= step ? 'bg-gradient-to-r from-purple-500 to-pink-500' : 'bg-gray-800'
            }`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -30 }}
          transition={{ duration: 0.2 }}
          className="flex-1"
        >
          <h2 className="text-2xl font-bold mb-1">{current.title}</h2>
          <p className="text-gray-500 text-sm mb-6">{current.subtitle}</p>

          {current.type === 'select' && (
            <div className="space-y-3">
              {current.options.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => updateField(current.field, opt.value)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all ${
                    data[current.field] === opt.value
                      ? 'border-neon-purple/50 bg-purple-500/10'
                      : 'border-gray-800 bg-dark-100 hover:border-gray-700'
                  }`}
                >
                  <div className="font-semibold">{opt.label}</div>
                  {opt.desc && <div className="text-xs text-gray-500 mt-0.5">{opt.desc}</div>}
                </button>
              ))}
            </div>
          )}

          {current.type === 'multi' && (
            <div className="space-y-4">
              {current.fields.map(f => (
                <div key={f.key}>
                  <label className="text-xs font-medium text-gray-400 mb-1 block">{f.label}</label>
                  {f.type === 'select' ? (
                    <select
                      value={data[f.key] || ''}
                      onChange={e => updateField(f.key, e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white"
                    >
                      <option value="">Seleccionar...</option>
                      {f.options.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={f.type}
                      value={data[f.key] || ''}
                      onChange={e => updateField(f.key, e.target.value)}
                      placeholder={f.placeholder}
                      className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white"
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {current.type === 'text' && (
            current.multiline ? (
              <textarea
                value={data[current.field] || ''}
                onChange={e => updateField(current.field, e.target.value)}
                placeholder={current.placeholder}
                rows={4}
                className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white resize-none"
              />
            ) : (
              <input
                type="text"
                value={data[current.field] || ''}
                onChange={e => updateField(current.field, e.target.value)}
                placeholder={current.placeholder}
                className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white"
              />
            )
          )}
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex gap-3 mt-8">
        {step > 0 && (
          <button
            onClick={() => setStep(s => s - 1)}
            className="px-4 py-3 rounded-xl border border-gray-800 text-gray-400 hover:border-gray-600"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        <button
          onClick={isLast ? handleFinish : () => setStep(s => s + 1)}
          disabled={!canAdvance() || loading}
          className="btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-30"
        >
          {loading ? '⏳ Guardando...' : isLast ? '¡Vamos! 🚀' : 'Siguiente'}
          {!isLast && <ChevronRight size={18} />}
        </button>
      </div>
    </div>
  );
}
