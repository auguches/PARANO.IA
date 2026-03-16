import { Outlet, NavLink, useLocation, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, MessageCircle, UtensilsCrossed, Dumbbell, Music, User } from 'lucide-react';

const navItems = [
  { path: '/dashboard', icon: Home, label: 'Inicio' },
  { path: '/meals', icon: UtensilsCrossed, label: 'Comidas' },
  { path: '/chat', icon: MessageCircle, label: 'Coach' },
  { path: '/workouts', icon: Dumbbell, label: 'Gym' },
  { path: '/music', icon: Music, label: 'Música' },
];

export default function Layout() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-dark-500 flex flex-col">
      {/* Header */}
      <header className="glass-strong sticky top-0 z-40 px-4 py-3 flex items-center justify-between">
        <h1 className="text-lg font-bold gradient-text">Jelti</h1>
        <Link to="/profile" className="p-1.5 rounded-lg hover:bg-gray-800/50 transition-colors">
          <User size={18} className="text-gray-400" />
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* Bottom Nav */}
      <nav className="glass-strong fixed bottom-0 inset-x-0 z-50 flex items-center justify-around px-2 py-2 safe-area-pb">
        {navItems.map(({ path, icon: Icon, label }) => {
          const isActive = location.pathname === path;
          return (
            <NavLink
              key={path}
              to={path}
              className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all"
            >
              <div className={`p-1.5 rounded-lg transition-all ${
                isActive
                  ? 'bg-gradient-to-br from-purple-500/20 to-pink-500/20'
                  : ''
              }`}>
                <Icon size={20} className={isActive ? 'text-neon-purple' : 'text-gray-500'} />
              </div>
              <span className={`text-[10px] font-medium ${
                isActive ? 'text-neon-purple' : 'text-gray-500'
              }`}>
                {label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -bottom-0 w-8 h-0.5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full"
                />
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
