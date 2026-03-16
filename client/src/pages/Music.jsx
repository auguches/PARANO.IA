import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Music, Play, Pause, SkipForward, SkipBack, Search,
  Link2, Unlink, ExternalLink, Disc3, Headphones, Zap
} from 'lucide-react';
import { api } from '../utils/api';

export default function MusicPage() {
  const [status, setStatus] = useState({ spotify: false, youtube: false });
  const [nowPlaying, setNowPlaying] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [workoutPlaylists, setWorkoutPlaylists] = useState([]);
  const [ytWorkout, setYtWorkout] = useState([]);
  const [activeTab, setActiveTab] = useState('spotify');
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();

    // Check URL params for connection result
    const params = new URLSearchParams(window.location.search);
    if (params.get('connected')) {
      loadStatus();
      window.history.replaceState({}, '', '/music');
    }
    if (params.get('error')) {
      window.history.replaceState({}, '', '/music');
    }
  }, []);

  async function loadStatus() {
    try {
      const s = await api.musicStatus();
      setStatus(s);

      if (s.spotify) {
        loadNowPlaying();
        loadWorkoutPlaylists();
      }
      if (s.youtube) {
        loadYtWorkout();
      }
    } catch { /* ok */ } finally {
      setLoading(false);
    }
  }

  async function loadNowPlaying() {
    try {
      const data = await api.spotifyNowPlaying();
      if (data.playing) setNowPlaying(data.data);
      else setNowPlaying(null);
    } catch { /* ok */ }
  }

  async function loadWorkoutPlaylists() {
    try {
      const data = await api.spotifyWorkoutPlaylists();
      setWorkoutPlaylists(data);
    } catch { /* ok */ }
  }

  async function loadYtWorkout() {
    try {
      const data = await api.youtubeWorkoutMusic();
      setYtWorkout(data);
    } catch { /* ok */ }
  }

  async function connectSpotify() {
    try {
      const { url } = await api.spotifyAuth();
      window.location.href = url;
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async function connectYouTube() {
    try {
      const { url } = await api.youtubeAuth();
      window.location.href = url;
    } catch (err) {
      alert('Error: ' + err.message);
    }
  }

  async function disconnect(provider) {
    try {
      await api.disconnectMusic(provider);
      setStatus(prev => ({ ...prev, [provider]: false }));
      if (provider === 'spotify') {
        setNowPlaying(null);
        setWorkoutPlaylists([]);
      }
      if (provider === 'youtube') {
        setYtWorkout([]);
      }
    } catch { /* ok */ }
  }

  async function handleSearch() {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      if (activeTab === 'spotify' && status.spotify) {
        const data = await api.spotifySearch(searchQuery);
        setSearchResults(data.tracks?.items || []);
      } else if (activeTab === 'youtube' && status.youtube) {
        const data = await api.youtubeSearch(searchQuery);
        setSearchResults(data);
      }
    } catch { /* ok */ } finally {
      setSearching(false);
    }
  }

  async function playTrack(uri) {
    try {
      await api.spotifyPlay({ uri });
      setTimeout(loadNowPlaying, 500);
    } catch { /* ok */ }
  }

  async function togglePlayback() {
    try {
      if (nowPlaying?.is_playing) {
        await api.spotifyPause();
      } else {
        await api.spotifyPlay({});
      }
      setTimeout(loadNowPlaying, 500);
    } catch { /* ok */ }
  }

  async function skipNext() {
    try {
      await api.spotifyNext();
      setTimeout(loadNowPlaying, 500);
    } catch { /* ok */ }
  }

  async function skipPrev() {
    try {
      await api.spotifyPrevious();
      setTimeout(loadNowPlaying, 500);
    } catch { /* ok */ }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <Disc3 size={32} className="text-neon-purple animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Cargando música...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Música 🎵</h2>
        <p className="text-gray-500 text-sm mt-1">
          Entrena con tu música favorita
        </p>
      </div>

      {/* Connection Cards */}
      <div className="grid grid-cols-2 gap-3">
        <ConnectionCard
          name="Spotify"
          icon="🟢"
          connected={status.spotify}
          onConnect={connectSpotify}
          onDisconnect={() => disconnect('spotify')}
          color="from-green-500/20 to-green-600/20 border-green-500/30"
        />
        <ConnectionCard
          name="YT Music"
          icon="🔴"
          connected={status.youtube}
          onConnect={connectYouTube}
          onDisconnect={() => disconnect('youtube')}
          color="from-red-500/20 to-red-600/20 border-red-500/30"
        />
      </div>

      {/* Now Playing (Spotify) */}
      <AnimatePresence>
        {nowPlaying && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="glass rounded-2xl p-5"
          >
            <div className="flex items-center gap-1.5 mb-3">
              <Disc3 size={14} className="text-neon-green animate-spin" />
              <span className="text-xs font-bold text-neon-green uppercase">Reproduciendo ahora</span>
            </div>

            <div className="flex items-center gap-4">
              {nowPlaying.item?.album?.images?.[0] && (
                <img
                  src={nowPlaying.item.album.images[0].url}
                  alt="Album"
                  className="w-16 h-16 rounded-xl object-cover"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="font-bold text-sm truncate">{nowPlaying.item?.name}</div>
                <div className="text-xs text-gray-400 truncate">
                  {nowPlaying.item?.artists?.map(a => a.name).join(', ')}
                </div>
                <div className="text-[10px] text-gray-600 truncate mt-0.5">
                  {nowPlaying.item?.album?.name}
                </div>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-6 mt-4">
              <button onClick={skipPrev} className="p-2 text-gray-400 hover:text-white transition-colors">
                <SkipBack size={20} />
              </button>
              <button
                onClick={togglePlayback}
                className="p-3 rounded-full bg-gradient-to-br from-green-500 to-green-600 text-white hover:scale-105 transition-transform"
              >
                {nowPlaying.is_playing ? <Pause size={22} /> : <Play size={22} />}
              </button>
              <button onClick={skipNext} className="p-2 text-gray-400 hover:text-white transition-colors">
                <SkipForward size={20} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      {(status.spotify || status.youtube) && (
        <div className="space-y-3">
          {/* Tab selector */}
          <div className="flex gap-2">
            {status.spotify && (
              <button
                onClick={() => { setActiveTab('spotify'); setSearchResults([]); }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'spotify'
                    ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                    : 'glass text-gray-500'
                }`}
              >
                🟢 Spotify
              </button>
            )}
            {status.youtube && (
              <button
                onClick={() => { setActiveTab('youtube'); setSearchResults([]); }}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                  activeTab === 'youtube'
                    ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                    : 'glass text-gray-500'
                }`}
              >
                🔴 YT Music
              </button>
            )}
          </div>

          {/* Search bar */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                placeholder={`Buscar en ${activeTab === 'spotify' ? 'Spotify' : 'YouTube Music'}...`}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-dark-100 border border-gray-800 focus:border-neon-purple/50 focus:outline-none text-white text-sm"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={searching}
              className="btn-primary px-4"
            >
              {searching ? '...' : <Search size={18} />}
            </button>
          </div>

          {/* Search Results */}
          <AnimatePresence>
            {searchResults.length > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                {activeTab === 'spotify' && searchResults.map(track => (
                  <motion.button
                    key={track.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    onClick={() => playTrack(track.uri)}
                    className="w-full glass rounded-xl p-3 flex items-center gap-3 text-left hover:border-green-500/30 transition-all"
                  >
                    {track.album?.images?.[2] && (
                      <img src={track.album.images[2].url} alt="" className="w-10 h-10 rounded-lg" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate">{track.name}</div>
                      <div className="text-xs text-gray-500 truncate">{track.artists?.map(a => a.name).join(', ')}</div>
                    </div>
                    <Play size={16} className="text-neon-green flex-shrink-0" />
                  </motion.button>
                ))}

                {activeTab === 'youtube' && searchResults.map(video => (
                  <motion.a
                    key={video.id?.videoId}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    href={`https://music.youtube.com/watch?v=${video.id?.videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full glass rounded-xl p-3 flex items-center gap-3 text-left hover:border-red-500/30 transition-all block"
                  >
                    {video.snippet?.thumbnails?.default && (
                      <img src={video.snippet.thumbnails.default.url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold truncate">{video.snippet?.title}</div>
                      <div className="text-xs text-gray-500 truncate">{video.snippet?.channelTitle}</div>
                    </div>
                    <ExternalLink size={16} className="text-neon-red flex-shrink-0" />
                  </motion.a>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Workout Playlists (Spotify) */}
      {status.spotify && workoutPlaylists.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
            <Headphones size={14} />
            Playlists para entrenar
          </h3>
          <div className="grid grid-cols-2 gap-3">
            {workoutPlaylists.slice(0, 6).map(pl => (
              <motion.button
                key={pl.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => playTrack(null)}
                className="glass rounded-2xl overflow-hidden text-left"
              >
                {pl.images?.[0] && (
                  <img src={pl.images[0].url} alt="" className="w-full aspect-square object-cover" />
                )}
                <div className="p-3">
                  <div className="text-xs font-bold truncate">{pl.name}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">{pl.tracks?.total} tracks</div>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* YouTube Workout Music */}
      {status.youtube && ytWorkout.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider flex items-center gap-2">
            <Zap size={14} />
            Música para entrenar (YouTube)
          </h3>
          <div className="space-y-2">
            {ytWorkout.slice(0, 8).map(video => (
              <a
                key={video.id?.videoId}
                href={`https://music.youtube.com/watch?v=${video.id?.videoId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="glass rounded-xl p-3 flex items-center gap-3 block hover:border-red-500/30 transition-all"
              >
                {video.snippet?.thumbnails?.default && (
                  <img src={video.snippet.thumbnails.default.url} alt="" className="w-12 h-12 rounded-lg object-cover" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{video.snippet?.title}</div>
                  <div className="text-xs text-gray-500 truncate">{video.snippet?.channelTitle}</div>
                </div>
                <ExternalLink size={14} className="text-gray-500 flex-shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Not connected message */}
      {!status.spotify && !status.youtube && (
        <div className="text-center py-12">
          <Music size={48} className="text-gray-700 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-400 mb-2">Conecta tu música</h3>
          <p className="text-sm text-gray-600 max-w-xs mx-auto">
            Vincula Spotify o YouTube Music para entrenar con tu música favorita 🎶
          </p>
        </div>
      )}
    </div>
  );
}

function ConnectionCard({ name, icon, connected, onConnect, onDisconnect, color }) {
  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      className={`rounded-2xl p-4 border transition-all ${
        connected
          ? `bg-gradient-to-br ${color}`
          : 'glass'
      }`}
    >
      <div className="text-2xl mb-2">{icon}</div>
      <div className="font-bold text-sm">{name}</div>
      <div className="text-[10px] text-gray-500 mb-3">
        {connected ? 'Conectado' : 'No conectado'}
      </div>
      {connected ? (
        <button
          onClick={onDisconnect}
          className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-400 transition-colors"
        >
          <Unlink size={12} /> Desconectar
        </button>
      ) : (
        <button
          onClick={onConnect}
          className="flex items-center gap-1 text-xs text-neon-purple hover:text-white transition-colors"
        >
          <Link2 size={12} /> Conectar
        </button>
      )}
    </motion.div>
  );
}
