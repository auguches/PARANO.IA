import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Camera, Trash2, Sparkles } from 'lucide-react';
import { api } from '../utils/api';

const quickPrompts = [
  '¿Qué debería comer ahora? 🍽️',
  'Dame mi plan de hoy 💪',
  '¿Qué suplemento me recomiendas? 💊',
  'Tips para dormir mejor 😴',
  '¿Cómo mejorar mi energía? ⚡',
];

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [showQuick, setShowQuick] = useState(true);
  const messagesEnd = useRef(null);
  const inputRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadHistory() {
    try {
      const history = await api.chatHistory();
      if (history.length > 0) {
        setMessages(history);
        setShowQuick(false);
      }
    } catch { /* first time */ }
  }

  async function sendMessage(text) {
    if (!text.trim() || loading) return;

    const userMsg = { role: 'user', content: text, created_at: new Date().toISOString() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setShowQuick(false);
    setLoading(true);

    try {
      const data = await api.sendMessage(text);
      const aiMsg = { role: 'assistant', content: data.response, created_at: new Date().toISOString() };
      setMessages(prev => [...prev, aiMsg]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '❌ Ups, algo falló. Intenta de nuevo.',
        created_at: new Date().toISOString()
      }]);
    } finally {
      setLoading(false);
    }
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setShowQuick(false);

    const userMsg = {
      role: 'user',
      content: '📸 [Enviando foto para análisis...]',
      created_at: new Date().toISOString()
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const result = await api.uploadMealPhoto(file);
      const analysis = result.analysis;
      const content = analysis.raw || formatAnalysis(analysis);

      setMessages(prev => [...prev, {
        role: 'assistant',
        content,
        created_at: new Date().toISOString()
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '❌ No pude analizar la foto. ¿Puedes intentar con otra?',
        created_at: new Date().toISOString()
      }]);
    } finally {
      setLoading(false);
      fileRef.current.value = '';
    }
  }

  async function clearChat() {
    try {
      await api.clearChat();
      setMessages([]);
      setShowQuick(true);
    } catch { /* ok */ }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="text-5xl mb-4 animate-float">🧠⚡</div>
            <h2 className="text-xl font-bold gradient-text mb-2">¡Hola! Soy tu coach</h2>
            <p className="text-gray-500 text-sm">Pregúntame lo que quieras sobre tu salud</p>
          </div>
        )}

        {/* Quick prompts */}
        <AnimatePresence>
          {showQuick && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-wrap gap-2 justify-center"
            >
              {quickPrompts.map(p => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="glass px-3 py-2 rounded-xl text-xs text-gray-300 hover:text-white hover:border-neon-purple/30 transition-all"
                >
                  {p}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Message bubbles */}
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
              msg.role === 'user'
                ? 'bg-gradient-to-br from-purple-500/30 to-pink-500/30 border border-purple-500/20'
                : 'glass'
            }`}>
              {msg.role === 'assistant' && (
                <div className="flex items-center gap-1.5 mb-1">
                  <Sparkles size={12} className="text-neon-purple" />
                  <span className="text-[10px] font-bold text-neon-purple">PARANO.IA</span>
                </div>
              )}
              <div className="text-sm whitespace-pre-wrap leading-relaxed">
                {msg.content}
              </div>
            </div>
          </motion.div>
        ))}

        {/* Typing indicator */}
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex justify-start"
          >
            <div className="glass rounded-2xl px-4 py-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Sparkles size={12} className="text-neon-purple" />
                <span className="text-[10px] font-bold text-neon-purple">PARANO.IA</span>
              </div>
              <div className="flex gap-1.5">
                <span className="w-2 h-2 bg-neon-purple rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-neon-pink rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-neon-blue rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </motion.div>
        )}

        <div ref={messagesEnd} />
      </div>

      {/* Input */}
      <div className="glass-strong px-4 py-3 border-t border-gray-800/50">
        <div className="flex items-end gap-2">
          <input
            type="file"
            ref={fileRef}
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handlePhotoUpload}
          />

          <button
            onClick={() => fileRef.current?.click()}
            disabled={loading}
            className="p-2.5 rounded-xl bg-dark-100 text-gray-400 hover:text-neon-purple transition-colors disabled:opacity-50"
          >
            <Camera size={20} />
          </button>

          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="p-2.5 rounded-xl bg-dark-100 text-gray-400 hover:text-neon-red transition-colors"
            >
              <Trash2 size={20} />
            </button>
          )}

          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escribe tu mensaje..."
              rows={1}
              className="w-full px-4 py-2.5 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm resize-none"
              style={{ maxHeight: '120px' }}
            />
          </div>

          <button
            onClick={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl btn-primary disabled:opacity-30"
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}

function formatAnalysis(a) {
  if (!a.name) return JSON.stringify(a, null, 2);
  let text = `🍽️ **${a.name}**\n\n`;
  if (a.calories) text += `🔥 ${a.calories} kcal\n`;
  if (a.macros) text += `💪 P: ${a.macros.protein}g | C: ${a.macros.carbs}g | G: ${a.macros.fat}g\n`;
  if (a.healthScore) text += `❤️ Score: ${a.healthScore}/10\n`;
  if (a.fitComment) text += `\n${a.fitComment}\n`;
  if (a.tips?.length) text += `\n💡 Tips:\n${a.tips.map(t => `• ${t}`).join('\n')}`;
  return text;
}
