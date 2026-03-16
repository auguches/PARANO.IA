import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { supabase } from '../services/supabase.js';
import dotenv from 'dotenv';

dotenv.config();

const router = Router();

// ─── Spotify OAuth ───

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const SPOTIFY_REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:3001/api/music/spotify/callback';

const SPOTIFY_SCOPES = [
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'user-library-read',
  'playlist-read-private',
  'streaming',
  'user-read-recently-played',
  'user-top-read',
].join(' ');

// Start Spotify OAuth
router.get('/spotify/auth', requireAuth, (req, res) => {
  const state = Buffer.from(JSON.stringify({ userId: req.user.id })).toString('base64');
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: SPOTIFY_CLIENT_ID,
    scope: SPOTIFY_SCOPES,
    redirect_uri: SPOTIFY_REDIRECT_URI,
    state,
    show_dialog: 'true',
  });
  res.json({ url: `https://accounts.spotify.com/authorize?${params}` });
});

// Spotify OAuth callback
router.get('/spotify/callback', async (req, res) => {
  const { code, state } = req.query;

  try {
    const { userId } = JSON.parse(Buffer.from(state, 'base64').toString());

    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: SPOTIFY_REDIRECT_URI,
      }),
    });

    const tokens = await tokenRes.json();

    if (tokens.error) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?error=spotify_auth_failed`);
    }

    // Save tokens
    await supabase.from('music_connections').upsert({
      user_id: userId,
      provider: 'spotify',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
    }, { onConflict: 'user_id,provider' });

    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?connected=spotify`);
  } catch (err) {
    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?error=spotify_auth_failed`);
  }
});

// Refresh Spotify token
async function refreshSpotifyToken(userId) {
  const { data: conn } = await supabase
    .from('music_connections')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'spotify')
    .single();

  if (!conn?.refresh_token) return null;

  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Authorization': 'Basic ' + Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString('base64'),
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: conn.refresh_token,
    }),
  });

  const tokens = await tokenRes.json();
  if (tokens.error) return null;

  await supabase.from('music_connections').update({
    access_token: tokens.access_token,
    expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
  }).eq('user_id', userId).eq('provider', 'spotify');

  return tokens.access_token;
}

async function getSpotifyToken(userId) {
  const { data: conn } = await supabase
    .from('music_connections')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'spotify')
    .single();

  if (!conn) return null;

  if (new Date(conn.expires_at) <= new Date()) {
    return refreshSpotifyToken(userId);
  }

  return conn.access_token;
}

// Spotify API proxy - now playing
router.get('/spotify/now-playing', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.json({ connected: false });

    const resp = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { 'Authorization': `Bearer ${token}` },
    });

    if (resp.status === 204) return res.json({ connected: true, playing: false });
    const data = await resp.json();
    res.json({ connected: true, playing: data.is_playing, data });
  } catch {
    res.json({ connected: false });
  }
});

// Spotify search
router.get('/spotify/search', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado a Spotify' });

    const { q, type = 'track' } = req.query;
    const resp = await fetch(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=${type}&limit=10`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await resp.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Spotify play
router.post('/spotify/play', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado a Spotify' });

    const { uri, context_uri, device_id } = req.body;
    const body = {};
    if (context_uri) body.context_uri = context_uri;
    if (uri) body.uris = [uri];

    const url = device_id
      ? `https://api.spotify.com/v1/me/player/play?device_id=${device_id}`
      : 'https://api.spotify.com/v1/me/player/play';

    await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Spotify pause
router.post('/spotify/pause', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado' });

    await fetch('https://api.spotify.com/v1/me/player/pause', {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Spotify skip
router.post('/spotify/next', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    await fetch('https://api.spotify.com/v1/me/player/next', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Spotify previous
router.post('/spotify/previous', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    await fetch('https://api.spotify.com/v1/me/player/previous', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
    });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get workout playlists from Spotify
router.get('/spotify/workout-playlists', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado' });

    const resp = await fetch(
      'https://api.spotify.com/v1/search?q=workout+gym+training&type=playlist&limit=10',
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await resp.json();
    res.json(data.playlists?.items || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user's top tracks
router.get('/spotify/top-tracks', requireAuth, async (req, res) => {
  try {
    const token = await getSpotifyToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado' });

    const resp = await fetch(
      'https://api.spotify.com/v1/me/top/tracks?limit=20&time_range=short_term',
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await resp.json();
    res.json(data.items || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── YouTube Music ───
// YTMusic uses YouTube Data API v3 + OAuth2

const YT_CLIENT_ID = process.env.YOUTUBE_CLIENT_ID;
const YT_CLIENT_SECRET = process.env.YOUTUBE_CLIENT_SECRET;
const YT_REDIRECT_URI = process.env.YOUTUBE_REDIRECT_URI || 'http://localhost:3001/api/music/youtube/callback';

const YT_SCOPES = 'https://www.googleapis.com/auth/youtube.readonly';

// Start YouTube OAuth
router.get('/youtube/auth', requireAuth, (req, res) => {
  const state = Buffer.from(JSON.stringify({ userId: req.user.id })).toString('base64');
  const params = new URLSearchParams({
    client_id: YT_CLIENT_ID,
    redirect_uri: YT_REDIRECT_URI,
    response_type: 'code',
    scope: YT_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    state,
  });
  res.json({ url: `https://accounts.google.com/o/oauth2/v2/auth?${params}` });
});

// YouTube OAuth callback
router.get('/youtube/callback', async (req, res) => {
  const { code, state } = req.query;

  try {
    const { userId } = JSON.parse(Buffer.from(state, 'base64').toString());

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: YT_CLIENT_ID,
        client_secret: YT_CLIENT_SECRET,
        redirect_uri: YT_REDIRECT_URI,
        grant_type: 'authorization_code',
      }),
    });

    const tokens = await tokenRes.json();

    if (tokens.error) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?error=youtube_auth_failed`);
    }

    await supabase.from('music_connections').upsert({
      user_id: userId,
      provider: 'youtube',
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
    }, { onConflict: 'user_id,provider' });

    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?connected=youtube`);
  } catch {
    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/music?error=youtube_auth_failed`);
  }
});

// Refresh YouTube token
async function refreshYouTubeToken(userId) {
  const { data: conn } = await supabase
    .from('music_connections')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'youtube')
    .single();

  if (!conn?.refresh_token) return null;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: YT_CLIENT_ID,
      client_secret: YT_CLIENT_SECRET,
      refresh_token: conn.refresh_token,
      grant_type: 'refresh_token',
    }),
  });

  const tokens = await tokenRes.json();
  if (tokens.error) return null;

  await supabase.from('music_connections').update({
    access_token: tokens.access_token,
    expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
  }).eq('user_id', userId).eq('provider', 'youtube');

  return tokens.access_token;
}

async function getYouTubeToken(userId) {
  const { data: conn } = await supabase
    .from('music_connections')
    .select('*')
    .eq('user_id', userId)
    .eq('provider', 'youtube')
    .single();

  if (!conn) return null;

  if (new Date(conn.expires_at) <= new Date()) {
    return refreshYouTubeToken(userId);
  }

  return conn.access_token;
}

// YouTube Music search (music category)
router.get('/youtube/search', requireAuth, async (req, res) => {
  try {
    const token = await getYouTubeToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado a YouTube Music' });

    const { q } = req.query;
    const params = new URLSearchParams({
      part: 'snippet',
      q: q,
      type: 'video',
      videoCategoryId: '10', // Music category
      maxResults: '10',
    });

    const resp = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params}`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await resp.json();
    res.json(data.items || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// YouTube Music - get workout music
router.get('/youtube/workout-music', requireAuth, async (req, res) => {
  try {
    const token = await getYouTubeToken(req.user.id);
    if (!token) return res.status(401).json({ error: 'No conectado' });

    const params = new URLSearchParams({
      part: 'snippet',
      q: 'workout music gym motivation mix',
      type: 'video',
      videoCategoryId: '10',
      maxResults: '15',
    });

    const resp = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${params}`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await resp.json();
    res.json(data.items || []);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get connection status for both services
router.get('/status', requireAuth, async (req, res) => {
  try {
    const { data: connections } = await supabase
      .from('music_connections')
      .select('provider, expires_at')
      .eq('user_id', req.user.id);

    const status = {
      spotify: false,
      youtube: false,
    };

    for (const conn of connections || []) {
      status[conn.provider] = true;
    }

    res.json(status);
  } catch {
    res.json({ spotify: false, youtube: false });
  }
});

// Disconnect a service
router.delete('/disconnect/:provider', requireAuth, async (req, res) => {
  const { provider } = req.params;
  await supabase
    .from('music_connections')
    .delete()
    .eq('user_id', req.user.id)
    .eq('provider', provider);

  res.json({ ok: true });
});

export default router;
