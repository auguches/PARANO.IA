const API_BASE = '/api';

function getToken() {
  const session = localStorage.getItem('paranoia_session');
  if (!session) return null;
  try {
    return JSON.parse(session).access_token;
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body instanceof FormData
      ? options.body
      : options.body ? JSON.stringify(options.body) : undefined,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || 'Error en la solicitud');
  }

  return data;
}

export const api = {
  // Auth
  signup: (body) => request('/auth/signup', { method: 'POST', body }),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),

  // Chat
  chatHistory: () => request('/chat/history'),
  sendMessage: (message) => request('/chat/send', { method: 'POST', body: { message } }),
  clearChat: () => request('/chat/clear', { method: 'DELETE' }),

  // Meals
  getMeals: (params) => {
    const query = params ? '?' + new URLSearchParams(params).toString() : '';
    return request(`/meals${query}`);
  },
  logMeal: (body) => request('/meals', { method: 'POST', body }),
  deleteMeal: (id) => request(`/meals/${id}`, { method: 'DELETE' }),
  mealSuggestions: () => request('/meals/suggestions'),

  // Workouts
  getWorkouts: () => request('/workouts'),
  getWorkoutPlan: () => request('/workouts/plan'),
  logWorkout: (body) => request('/workouts', { method: 'POST', body }),
  workoutStats: () => request('/workouts/stats'),

  // Profile
  getProfile: () => request('/profile'),
  updateProfile: (body) => request('/profile', { method: 'PUT', body }),
  getDailySummary: () => request('/profile/summary'),

  // Upload
  uploadMealPhoto: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return request('/upload/meal', { method: 'POST', body: form });
  },
  uploadWorkoutPhoto: (file) => {
    const form = new FormData();
    form.append('photo', file);
    return request('/upload/workout', { method: 'POST', body: form });
  },
};
