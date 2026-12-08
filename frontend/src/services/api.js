import axios from 'axios';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

const api = axios.create({ baseURL: `${API_URL}/api/v1` });

const withToken = (token) => ({ headers: { Authorization: `Bearer ${token}` } });

export const loginUser = (credentials) => api.post('/auth/login', credentials);
export const registerUser = (details) => api.post('/auth/register', details);

export const getHubs = () => api.get('/hubs');
export const toggleHub = (hubId, token) => api.patch(`/hubs/${hubId}`, null, withToken(token));

export const bookParcel = (parcel, token) => api.post('/parcels', parcel, withToken(token));
export const getMyParcels = (token) => api.get('/parcels/my', withToken(token));
export const getAllParcels = (token) => api.get('/parcels', withToken(token));
export const cancelParcel = (parcelId, token) => api.patch(`/parcels/${parcelId}/cancel`, null, withToken(token));
export const updateParcelStatus = (parcelId, status, token) =>
  api.patch(`/parcels/${parcelId}/status`, { status }, withToken(token));

// Turns an Axios error into a readable message from the API's { success:false, message, errors } body
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error.response?.data;
  if (data?.errors?.length) return data.errors.join('. ');
  if (data?.message) return data.message;
  if (!error.response) return 'Cannot reach the server. Is the backend running?';
  return fallback;
}
