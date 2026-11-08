import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 8000
});

export const obtenerSalidas = async (filtros = {}) => {
  const params = {};
  if (filtros.destino) params.destino = filtros.destino;
  if (filtros.fecha) params.fecha = filtros.fecha;
  if (filtros.tipo) params.tipo = filtros.tipo;
  if (filtros.busqueda) params.busqueda = filtros.busqueda;

  const response = await apiClient.get('/salidas', { params });
  return response.data;
};

export const obtenerSalidaPorId = async (id) => {
  const response = await apiClient.get(`/salidas/${id}`);
  return response.data;
};

export const obtenerDestinos = async () => {
  const response = await apiClient.get('/destinos');
  return response.data;
};

export const crearSalida = async (datosSalida) => {
  const response = await apiClient.post('/salidas', datosSalida);
  return response.data;
};

export const actualizarSalida = async (id, datosSalida) => {
  const response = await apiClient.put(`/salidas/${id}`, datosSalida);
  return response.data;
};

export const eliminarSalida = async (id) => {
  await apiClient.delete(`/salidas/${id}`);
  return true;
};

