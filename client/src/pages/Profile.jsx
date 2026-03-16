import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Save, LogOut, Heart, Dumbbell, UtensilsCrossed, Moon, Zap } from 'lucide-react';
import { api } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const goalLabels = {
  lose_fat: '🔥 Perder grasa',
  gain_muscle: '💪 Ganar músculo',
  maintain: '⚖️ Mantenerme',
  health: '🧬 Salud general',
  performance: '⚡ Rendimiento'
};

const levelLabels = {
  beginner: '🌱 Principiante',
  intermediate: '🌿 Intermedio',
  advanced: '🌳 Avanzado',
  beast: '🦁 Bestia'
};

export default function Profile() {
  const { profile: authProfile, logout, refreshProfile } = useAuth();
  const [profile, setProfile] = useState(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({});

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    try {
      const data = await api.getProfile();
      setProfile(data);
      setForm(data);
    } catch { /* ok */ }
  }

  async function saveProfile() {
    setSaving(true);
    try {
      await api.updateProfile(form);
      await refreshProfile();
      setProfile(form);
      setEditing(false);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally {
      setSaving(false);
    }
  }

  function updateForm(key, value) {
    setForm(prev => ({ ...prev, [key]: value }));
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-500 animate-pulse">Cargando perfil...</p>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center mx-auto mb-3">
          <User size={36} className="text-white" />
        </div>
        <h2 className="text-xl font-bold">{profile.name || 'Usuario'}</h2>
        <p className="text-gray-500 text-sm">{profile.email}</p>
        <div className="flex justify-center gap-2 mt-2">
          <span className="text-xs glass px-3 py-1 rounded-full">
            {goalLabels[profile.goal] || profile.goal || 'Sin objetivo'}
          </span>
          <span className="text-xs glass px-3 py-1 rounded-full">
            {levelLabels[profile.experience_level] || profile.experience_level || 'Sin nivel'}
          </span>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <ProfileStat icon={Heart} label="Peso" value={`${profile.weight || '?'} kg`} />
        <ProfileStat icon={Zap} label="Altura" value={`${profile.height || '?'} cm`} />
        <ProfileStat icon={Moon} label="Edad" value={`${profile.age || '?'}`} />
      </div>

      {/* Edit form */}
      {editing ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-4"
        >
          <FormField label="Nombre" value={form.name} onChange={v => updateForm('name', v)} />
          <FormField label="Peso (kg)" value={form.weight} onChange={v => updateForm('weight', v)} type="number" />
          <FormField label="Altura (cm)" value={form.height} onChange={v => updateForm('height', v)} type="number" />
          <FormField label="Edad" value={form.age} onChange={v => updateForm('age', v)} type="number" />

          <div>
            <label className="text-xs font-medium text-gray-400 mb-1 block">Objetivo</label>
            <select
              value={form.goal || ''}
              onChange={e => updateForm('goal', e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
            >
              {Object.entries(goalLabels).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 mb-1 block">Nivel</label>
            <select
              value={form.experience_level || ''}
              onChange={e => updateForm('experience_level', e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
            >
              {Object.entries(levelLabels).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>

          <FormField
            label="Comidas favoritas"
            value={form.favorite_foods}
            onChange={v => updateForm('favorite_foods', v)}
            multiline
          />
          <FormField
            label="Restricciones alimentarias"
            value={form.dietary_restrictions}
            onChange={v => updateForm('dietary_restrictions', v)}
            multiline
          />
          <FormField
            label="Condiciones de salud"
            value={form.health_conditions}
            onChange={v => updateForm('health_conditions', v)}
            multiline
          />
          <FormField
            label="Suplementos actuales"
            value={form.supplements}
            onChange={v => updateForm('supplements', v)}
            multiline
          />
          <FormField
            label="Horas de sueño"
            value={form.sleep_hours}
            onChange={v => updateForm('sleep_hours', v)}
            type="number"
          />

          <div className="flex gap-3">
            <button
              onClick={saveProfile}
              disabled={saving}
              className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm"
            >
              <Save size={16} />
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
            <button
              onClick={() => { setEditing(false); setForm(profile); }}
              className="px-6 py-3 rounded-xl border border-gray-800 text-gray-400 text-sm"
            >
              Cancelar
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {/* Info cards */}
          {profile.favorite_foods && (
            <InfoCard icon={UtensilsCrossed} label="Comidas favoritas" value={profile.favorite_foods} />
          )}
          {profile.dietary_restrictions && (
            <InfoCard icon={Heart} label="Restricciones" value={profile.dietary_restrictions} />
          )}
          {profile.health_conditions && (
            <InfoCard icon={Heart} label="Condiciones de salud" value={profile.health_conditions} />
          )}
          {profile.supplements && (
            <InfoCard icon={Zap} label="Suplementos" value={profile.supplements} />
          )}
          {profile.sleep_hours && (
            <InfoCard icon={Moon} label="Horas de sueño" value={`${profile.sleep_hours} horas`} />
          )}

          <button
            onClick={() => setEditing(true)}
            className="btn-primary w-full text-sm"
          >
            Editar perfil ✏️
          </button>
        </div>
      )}

      {/* Logout */}
      <button
        onClick={logout}
        className="w-full py-3 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all text-sm flex items-center justify-center gap-2"
      >
        <LogOut size={16} /> Cerrar sesión
      </button>

      <p className="text-center text-gray-700 text-xs">
        PARANO.IA v1.0 🧠⚡ — Tu coach con IA
      </p>
    </div>
  );
}

function ProfileStat({ icon: Icon, label, value }) {
  return (
    <div className="glass rounded-2xl p-3 text-center">
      <Icon size={16} className="text-neon-purple mx-auto mb-1" />
      <div className="font-bold text-sm">{value}</div>
      <div className="text-[10px] text-gray-500">{label}</div>
    </div>
  );
}

function FormField({ label, value, onChange, type = 'text', multiline = false }) {
  return (
    <div>
      <label className="text-xs font-medium text-gray-400 mb-1 block">{label}</label>
      {multiline ? (
        <textarea
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          rows={3}
          className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm resize-none"
        />
      ) : (
        <input
          type={type}
          value={value || ''}
          onChange={e => onChange(e.target.value)}
          className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
        />
      )}
    </div>
  );
}

function InfoCard({ icon: Icon, label, value }) {
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase mb-1">
        <Icon size={14} className="text-neon-purple" />
        {label}
      </div>
      <p className="text-sm text-gray-300">{value}</p>
    </div>
  );
}
