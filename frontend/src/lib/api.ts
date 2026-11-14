const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api';

export function getStorageUrl(storagePath?: string): string {
  if (!storagePath) return '';
  if (
    storagePath.startsWith('http://') ||
    storagePath.startsWith('https://') ||
    storagePath.startsWith('blob:') ||
    storagePath.startsWith('data:')
  ) {
    return storagePath;
  }
  const token = localStorage.getItem('rea_session_token') || localStorage.getItem('cherrygold_token') || localStorage.getItem('luwai_token');
  const normalized = storagePath.replace(/\\/g, '/');
  const baseStorage = import.meta.env.VITE_STORAGE_BASE_URL || (
    API_BASE_URL.startsWith('http')
      ? API_BASE_URL.replace(/\/api\/?$/, '') + '/storage'
      : '/storage'
  );
  
  let cleanPath = normalized;
  if (cleanPath.startsWith('/storage/')) {
    cleanPath = cleanPath.replace(/^\/storage\//, '');
  } else if (cleanPath.startsWith('storage/')) {
    cleanPath = cleanPath.replace(/^storage\//, '');
  } else if (cleanPath.startsWith('/')) {
    cleanPath = cleanPath.replace(/^\//, '');
  }

  const url = `${baseStorage}/${cleanPath}`;
  if (token) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}token=${encodeURIComponent(token)}`;
  }
  return url;
}

export interface ApiResponse<T = any> {
  data?: T;
  error?: string;
  status: number;
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('rea_session_token') || localStorage.getItem('cherrygold_token') || localStorage.getItem('luwai_token');
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  // If not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (networkError: any) {
    console.error(`[API Network Error] ${options.method || 'GET'} ${API_BASE_URL}${endpoint}:`, networkError);
    throw new Error(
      `Backend server unreachable at ${API_BASE_URL}. Please ensure the server is running and accessible.`
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  const contentType = response.headers.get('content-type');
  let data: any = null;
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    if (response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const waitMsg = retryAfter ? ` Please wait ${retryAfter} seconds before retrying.` : ' Please slow down.';
      throw new Error(`Rate limit reached.${waitMsg}`);
    }
    if (response.status === 413) {
      throw new Error('Uploaded file exceeds maximum allowed size (10MB). Please select a smaller file.');
    }
    const detail = data?.detail || response.statusText || 'Request failed';
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }

  return data;
}

export const api = {
  // Auth & Guest Sessions
  createGuestSession: () => apiRequest('/auth/guest-session', { method: 'POST' }),
  revokeSession: () => apiRequest('/auth/revoke-session', { method: 'POST' }),
  register: (payload: any) => apiRequest('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => apiRequest('/auth/me'),

  // Projects
  getProjects: (category?: string) => apiRequest(`/projects${category ? `?category=${category}` : ''}`),
  getProject: (id: number) => apiRequest(`/projects/${id}`),
  createProject: (payload: any) => apiRequest('/projects', { method: 'POST', body: JSON.stringify(payload) }),
  deleteProject: (id: number) => apiRequest(`/projects/${id}`, { method: 'DELETE' }),

  // Jobs
  getJob: (id: string) => apiRequest(`/jobs/${id}`),
  getUserJobs: () => apiRequest('/jobs'),
  cancelJob: (id: string) => apiRequest(`/jobs/${id}/cancel`, { method: 'POST' }),

  // AI Tasks (multipart FormData)
  redesignRoom: (formData: FormData) => apiRequest('/ai/redesign-room', { method: 'POST', body: formData }),
  editDesign: (formData: FormData) => apiRequest('/ai/edit-design', { method: 'POST', body: formData }),
  getDesignVersions: (jobId: string) => apiRequest(`/ai/design-versions/${jobId}`),
  redesignExterior: (formData: FormData) => apiRequest('/ai/redesign-exterior', { method: 'POST', body: formData }),
  removeObject: (formData: FormData) => apiRequest('/ai/remove-object', { method: 'POST', body: formData }),
  enhanceImage: (formData: FormData) => apiRequest('/ai/enhance-image', { method: 'POST', body: formData }),
  sketchToRender: (formData: FormData) => apiRequest('/ai/sketch-to-render', { method: 'POST', body: formData }),
  generate3D: (formData: FormData) => apiRequest('/ai/generate-3d', { method: 'POST', body: formData }),
  getCapabilities: () => apiRequest('/ai/capabilities'),

  // My Home 3D Studio
  listRooms: () => apiRequest('/rooms'),
  getRoom: (id: number) => apiRequest(`/rooms/${id}`),
  createRoom: (payload: any) => apiRequest('/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  updateRoom: (id: number, payload: any) => apiRequest(`/rooms/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteRoom: (id: number) => apiRequest(`/rooms/${id}`, { method: 'DELETE' }),
  validateRoomPhoto: (formData: FormData) => apiRequest('/rooms/validate-photo', { method: 'POST', body: formData }),
  parseFloorplan: (formData: FormData) => apiRequest('/rooms/parse-floorplan', { method: 'POST', body: formData }),
  uploadRoomPhoto: (id: number, formData: FormData) => apiRequest(`/rooms/${id}/upload-photo`, { method: 'POST', body: formData }),
  reconstructRoom3D: (id: number, formData?: FormData) => apiRequest(`/rooms/${id}/reconstruct-3d`, { method: 'POST', body: formData }),
  saveRoomSnapshot: (id: number, formData: FormData) => apiRequest(`/rooms/${id}/snapshot`, { method: 'POST', body: formData }),
  generateRoomAiStyle: (id: number, formData: FormData) => apiRequest(`/rooms/${id}/ai-style`, { method: 'POST', body: formData }),
  applyRoomVersion: (id: number, versionId: string) => apiRequest(`/rooms/${id}/versions/${versionId}/apply`, { method: 'PUT' }),
};
