const rawApiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/notes').replace(/\/+$/, '');
const API_URL = rawApiUrl.endsWith('/api/notes') ? rawApiUrl : `${rawApiUrl}/api/notes`;

async function request(path = '', options = {}, fallbackMessage = 'Request failed') {
  const res = await fetch(`${API_URL}${path}`, options);

  if (!res.ok) {
    let message = fallbackMessage;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return res.status === 204 ? null : res.json();
}

export const getNotes = () => request('', {}, 'Failed to load notes');

export const getNoteById = (id) => request(`/${id}`, {}, 'Failed to load note');

export const createNote = (note) =>
  request(
    '',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note),
    },
    'Failed to create note'
  );

export const updateNote = (id, note) =>
  request(
    `/${id}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(note),
    },
    'Failed to update note'
  );

export const deleteNote = (id) =>
  request(`/${id}`, { method: 'DELETE' }, 'Failed to delete note');
