import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

export default function Signup() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    setLoading(true);
    try {
      await signup(email, password, name);
      navigate('/onboarding');
    } catch (err) {
      setError(err.message || 'Error al crear cuenta');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-dark-500 flex flex-col items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <div className="text-4xl mb-3">💪🔥</div>
          <h1 className="text-2xl font-bold gradient-text">Crea tu cuenta</h1>
          <p className="text-gray-500 text-sm mt-1">Tu transformación empieza aquí</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-gray-400 mb-1 block">¿Cómo te llamas?</label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none transition-colors text-white"
              placeholder="Tu nombre"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 mb-1 block">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none transition-colors text-white"
              placeholder="tu@email.com"
              required
            />
          </div>

          <div>
            <label className="text-xs font-medium text-gray-400 mb-1 block">Contraseña</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none transition-colors text-white"
              placeholder="Mínimo 6 caracteres"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full disabled:opacity-50"
          >
            {loading ? '⏳ Creando...' : 'Crear cuenta 🎉'}
          </button>
        </form>

        <p className="text-center text-gray-500 text-sm mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="text-neon-purple hover:underline">
            Iniciar sesión
          </Link>
        </p>

        <Link to="/" className="block text-center text-gray-600 text-xs mt-4 hover:text-gray-400">
          ← Volver al inicio
        </Link>
      </motion.div>
    </div>
  );
}
