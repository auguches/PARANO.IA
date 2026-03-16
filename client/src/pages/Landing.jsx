import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Brain, Zap, Camera, Dumbbell, UtensilsCrossed, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const features = [
  { icon: Brain, title: 'IA que te conoce', desc: 'Se adapta a tus gustos, metas y estilo de vida' },
  { icon: Camera, title: 'Foto = Análisis', desc: 'Manda foto de tu comida y obtén datos al instante' },
  { icon: Dumbbell, title: 'Plans únicos', desc: 'Cada día un plan diferente, sin rutinas aburridas' },
  { icon: UtensilsCrossed, title: 'Come rico y sano', desc: 'No dietas genéricas, comida que SÍ te gusta' },
  { icon: Zap, title: 'Biohacking', desc: 'Suplementos, hacks y tips de vanguardia' },
  { icon: TrendingUp, title: 'Resultados reales', desc: 'Datos, progreso visible y motivación constante' },
];

export default function Landing() {
  const { isAuthenticated, isOnboarded } = useAuth();

  if (isAuthenticated && isOnboarded) {
    return <Link to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-dark-500 overflow-hidden">
      {/* Hero */}
      <div className="relative px-6 pt-16 pb-12">
        {/* Glow background */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute top-20 right-0 w-64 h-64 bg-pink-500/10 rounded-full blur-3xl" />

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="relative text-center"
        >
          <div className="text-6xl mb-6 animate-float">🧠⚡</div>
          <h1 className="text-5xl font-black mb-3">
            <span className="gradient-text">PARANO.IA</span>
          </h1>
          <p className="text-xl text-gray-300 mb-2 font-light">
            Tu coach de salud con IA
          </p>
          <p className="text-sm text-gray-500 max-w-xs mx-auto mb-8">
            Hackea tu cuerpo. Sin rutinas aburridas. Con datos, con ganas y con mucho conocimiento.
          </p>

          <div className="flex flex-col gap-3 max-w-xs mx-auto">
            <Link to="/signup" className="btn-primary text-center text-lg">
              Empezar ahora 🚀
            </Link>
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl font-semibold text-gray-300 border border-gray-700 hover:border-neon-purple/50 transition-all text-center"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Features */}
      <div className="px-6 py-12">
        <h2 className="text-center text-sm font-bold text-gray-500 uppercase tracking-wider mb-8">
          Todo lo que necesitas
        </h2>
        <div className="grid grid-cols-2 gap-3 max-w-lg mx-auto">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 * i, duration: 0.4 }}
              className="glass rounded-2xl p-4"
            >
              <f.icon size={24} className="text-neon-purple mb-2" />
              <h3 className="font-bold text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-gray-400">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div className="text-center py-8 text-gray-600 text-xs">
        <p>Hecho con 🧠 y mucha paranoia saludable</p>
      </div>
    </div>
  );
}
