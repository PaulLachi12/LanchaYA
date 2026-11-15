import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 8000
});

// --- SALIDAS ---
export const obtenerSalidas = async (filtros = {}) => {
  const params = {};
  if (filtros.destino) params.destino = filtros.destino;
  if (filtros.fecha) params.fecha = filtros.fecha;
  if (filtros.tipo) params.tipo = filtros.tipo;
  if (filtros.q || filtros.busqueda) params.q = filtros.q || filtros.busqueda;
  if (filtros.precioMin !== '' && filtros.precioMin !== undefined) params.precioMin = filtros.precioMin;
  if (filtros.precioMax !== '' && filtros.precioMax !== undefined) params.precioMax = filtros.precioMax;
  if (filtros.orden) params.orden = filtros.orden;
  if (filtros.dir) params.dir = filtros.dir;
  if (filtros.rango) params.rango = filtros.rango;
  if (filtros.empresaId) params.empresaId = filtros.empresaId;
  if (filtros.page) params.page = filtros.page;
  if (filtros.limit) params.limit = filtros.limit;

  const response = await apiClient.get('/salidas', { params });
  const totalCount = response.headers['x-total-count'];
  const totalPages = response.headers['x-total-pages'];

  return {
    items: response.data,
    total: totalCount ? Number(totalCount) : response.data.length,
    totalPages: totalPages ? Number(totalPages) : 1
  };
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

export const cambiarEstadoSalida = async (id, estado) => {
  const response = await apiClient.patch(`/salidas/${id}/estado`, { estado });
  return response.data;
};

export const eliminarSalida = async (id) => {
  await apiClient.delete(`/salidas/${id}`);
  return true;
};

// --- EMPRESAS FLUVIALES ---
export const obtenerEmpresas = async () => {
  const response = await apiClient.get('/empresas');
  return response.data;
};

export const crearEmpresa = async (datosEmpresa) => {
  const response = await apiClient.post('/empresas', datosEmpresa);
  return response.data;
};

export const actualizarEmpresa = async (id, datosEmpresa) => {
  const response = await apiClient.put(`/empresas/${id}`, datosEmpresa);
  return response.data;
};

export const eliminarEmpresa = async (id) => {
  await apiClient.delete(`/empresas/${id}`);
  return true;
};

export const obtenerSalidasPorEmpresa = async (id) => {
  const response = await apiClient.get(`/empresas/${id}/salidas`);
  return response.data;
};

// --- RESERVAS DE CUPOS ---
export const obtenerReservasPorSalida = async (salidaId) => {
  const response = await apiClient.get(`/salidas/${salidaId}/reservas`);
  return response.data;
};

export const crearReserva = async (salidaId, datosReserva) => {
  const response = await apiClient.post(`/salidas/${salidaId}/reservas`, datosReserva);
  return response.data;
};

export const consultarReservaPorCodigo = async (codigo) => {
  const response = await apiClient.get(`/reservas/${encodeURIComponent(codigo.trim())}`);
  return response.data;
};

export const cancelarReserva = async (id) => {
  await apiClient.delete(`/reservas/${id}`);
  return true;
};

// --- PANEL DE ESTADÍSTICAS ---
export const obtenerEstadisticas = async () => {
  const response = await apiClient.get('/estadisticas');
  return response.data;
};
