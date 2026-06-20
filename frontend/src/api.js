import axios from 'axios';

const API_BASE = process.env.REACT_APP_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

export const analyzePhoto = async (imageBase64, location = 'Not specified', projectId = 'default') => {
  const response = await api.post('/api/analyze', {
    image_base64: imageBase64,
    location,
    project_id: projectId,
  });
  return response.data;
};

export const getPunchItems = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.project_id) params.append('project_id', filters.project_id);
  if (filters.severity) params.append('severity', filters.severity);
  if (filters.category) params.append('category', filters.category);
  if (filters.status) params.append('status', filters.status);
  const response = await api.get(`/api/punch-items?${params}`);
  return response.data;
};

export const updatePunchItem = async (itemId, updateData) => {
  const response = await api.put(`/api/punch-items/${itemId}`, updateData);
  return response.data;
};

export const deletePunchItem = async (itemId) => {
  const response = await api.delete(`/api/punch-items/${itemId}`);
  return response.data;
};

export const getStats = async (projectId = 'default') => {
  const response = await api.get(`/api/stats?project_id=${projectId}`);
  return response.data;
};

export const getStatsByCategory = async (projectId = 'default') => {
  const response = await api.get(`/api/stats/by-category?project_id=${projectId}`);
  return response.data;
};
