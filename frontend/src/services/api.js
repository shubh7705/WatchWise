const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
let csrfToken;

export async function request(path, method = 'GET', data) {
  const headers = { Accept: 'application/json' };
  if (method !== 'GET') {
    if (!csrfToken) await request('/auth/session/');
    headers['X-CSRFToken'] = csrfToken;
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch(base + path, {
    method, headers, credentials: 'include', body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 403) csrfToken = undefined;
    throw new Error(result.error || `Request failed (${response.status}).`);
  }
  if (result.csrf) csrfToken = result.csrf;
  return result;
}

export async function collection(path, key) {
  const rows = [];
  let offset = 0;
  do {
    const result = await request(`${path}?offset=${offset}`);
    rows.push(...result[key]);
    offset = result.next_offset;
  } while (offset != null);
  return rows;
}
