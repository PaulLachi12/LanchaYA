import React, { useState, useEffect, useCallback } from 'react';
import {
  obtenerSalidas,
  obtenerDestinos,
  crearSalida,
  actualizarSalida,
  eliminarSalida
} from './services/api';
import SalidaCard from './components/SalidaCard';
import Filtros from './components/Filtros';
import SalidaForm from './components/SalidaForm';
import { IconPlus, IconShip } from './components/Icons';

const FILTROS_DEFAULT = {
  destino: '',
  fecha: '',
  tipo: '',
  busqueda: ''
};

export default function App() {
  const [salidas, setSalidas] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [filtros, setFiltros] = useState(FILTROS_DEFAULT);
  const [cargando, setCargando] = useState(true);
  const [errorConexion, setErrorConexion] = useState('');

  // Modales
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [salidaEnEdicion, setSalidaEnEdicion] = useState(null);
  const [enviandoForm, setEnviandoForm] = useState(false);

  const [salidaAEliminar, setSalidaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  // Toast tipo notificación discreta de macOS / iOS
  const [toast, setToast] = useState('');

  const triggerToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast('');
    }, 3200);
  };

  const cargarDestinos = useCallback(async () => {
    try {
      const data = await obtenerDestinos();
      setDestinos(data);
    } catch (err) {
      console.error('Error al obtener lista de destinos:', err);
    }
  }, []);

  const cargarSalidas = useCallback(async () => {
    setCargando(true);
    setErrorConexion('');
    try {
      const datos = await obtenerSalidas(filtros);
      const ordenadas = [...datos].sort(
        (a, b) => new Date(a.fechaHora) - new Date(b.fechaHora)
      );
      setSalidas(ordenadas);
    } catch (err) {
      console.error('Error de conexión:', err);
      setErrorConexion('No se pudo establecer conexión con el servidor (http://localhost:3000).');
    } finally {
      setCargando(false);
    }
  }, [filtros]);

  useEffect(() => {
    cargarDestinos();
  }, [cargarDestinos]);

  useEffect(() => {
    cargarSalidas();
  }, [cargarSalidas]);

  const handleChangeFiltro = (campo, valor) => {
    setFiltros((prev) => ({ ...prev, [campo]: valor }));
  };

  const handleLimpiarFiltros = () => {
    setFiltros(FILTROS_DEFAULT);
  };

  const handleAbrirNuevo = () => {
    setSalidaEnEdicion(null);
    setMostrarFormulario(true);
  };

  const handleAbrirEditar = (salida) => {
    setSalidaEnEdicion(salida);
    setMostrarFormulario(true);
  };

  const handleCerrarForm = () => {
    setMostrarFormulario(false);
    setSalidaEnEdicion(null);
  };

  const handleGuardarSalida = async (payload) => {
    setEnviandoForm(true);
    try {
      if (salidaEnEdicion) {
        await actualizarSalida(salidaEnEdicion.id, payload);
        triggerToast(`Salida hacia ${payload.destino} actualizada`);
      } else {
        await crearSalida(payload);
        triggerToast(`Salida hacia ${payload.destino} programada con éxito`);
      }
      setMostrarFormulario(false);
      setSalidaEnEdicion(null);
      await Promise.all([cargarSalidas(), cargarDestinos()]);
    } finally {
      setEnviandoForm(false);
    }
  };

  const handleConfirmarEliminar = async () => {
    if (!salidaAEliminar) return;
    setEliminando(true);
    try {
      await eliminarSalida(salidaAEliminar.id);
      triggerToast(`Salida hacia ${salidaAEliminar.destino} eliminada`);
      setSalidaAEliminar(null);
      await Promise.all([cargarSalidas(), cargarDestinos()]);
    } catch (err) {
      alert(err.response?.data?.error || 'No se pudo eliminar el registro.');
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="site-wrapper">
      {/* Barra de navegación superior fija y traslúcida (Apple frosted-glass) */}
      <header className="site-nav">
        <div className="site-nav__inner">
          <div className="site-brand">
            <span className="site-brand__symbol">
              <IconShip size={18} />
            </span>
            <span className="site-brand__title">LanchaYa</span>
            <span className="site-brand__region">Iquitos</span>
          </div>

          <div className="site-nav__actions">
            <button
              type="button"
              className="apple-btn apple-btn--primary apple-btn--sm"
              onClick={handleAbrirNuevo}
            >
              <IconPlus size={14} />
              <span>Nueva salida</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero conciso: Título de categoría según taste-skill (sin rodeos publicitarios) */}
      <section className="hero-section">
        <div className="site-container">
          <div className="hero-text-block">
            <p className="hero-eyebrow">Cuenca Amazónica · Loreto, Perú</p>
            <h1 className="hero-title">
              Salidas fluviales diarias desde los puertos de Iquitos.
            </h1>
            <p className="hero-fact">
              Horarios, tarifas y cupos confirmados para lanchas y rápidos en Puerto Productores, Henry, Masusa y Bellavista Nanay.
            </p>
          </div>
        </div>
      </section>

      {/* Notificación flotante sutil */}
      {toast && (
        <div className="apple-toast" role="status">
          <span className="toast-dot" />
          <span>{toast}</span>
        </div>
      )}

      {/* Cuerpo principal con filtros y listado */}
      <main className="site-container main-content">
        <Filtros
          filtros={filtros}
          destinos={destinos}
          onChangeFiltro={handleChangeFiltro}
          onLimpiarFiltros={handleLimpiarFiltros}
          totalResultados={salidas.length}
        />

        {/* 1. Estado de carga */}
        {cargando && (
          <div className="apple-status-box" role="status">
            <div className="apple-spinner" />
            <p className="status-text">Actualizando programación fluvial...</p>
          </div>
        )}

        {/* 2. Error de conexión */}
        {!cargando && errorConexion && (
          <div className="apple-status-box apple-status-box--error" role="alert">
            <h2 className="status-title">Sin comunicación con el servidor</h2>
            <p className="status-desc">{errorConexion}</p>
            <button
              type="button"
              className="apple-btn apple-btn--secondary"
              onClick={() => {
                cargarDestinos();
                cargarSalidas();
              }}
            >
              Reintentar conexión
            </button>
          </div>
        )}

        {/* 3. Lista vacía */}
        {!cargando && !errorConexion && salidas.length === 0 && (
          <div className="apple-status-box">
            <h2 className="status-title">No hay salidas para este criterio</h2>
            <p className="status-desc">
              Ninguna embarcación coincide con los filtros aplicados. Puedes restablecer los criterios o registrar una nueva salida.
            </p>
            <div className="status-actions">
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={handleLimpiarFiltros}
              >
                Limpiar búsqueda
              </button>
              <button
                type="button"
                className="apple-btn apple-btn--secondary"
                onClick={handleAbrirNuevo}
              >
                Publicar salida
              </button>
            </div>
          </div>
        )}

        {/* 4. Grid de tarjetas */}
        {!cargando && !errorConexion && salidas.length > 0 && (
          <section className="boat-grid" aria-label="Programación de salidas fluviales">
            {salidas.map((salida) => (
              <SalidaCard
                key={salida.id}
                salida={salida}
                onEditar={handleAbrirEditar}
                onEliminar={setSalidaAEliminar}
              />
            ))}
          </section>
        )}
      </main>

      {/* Modal Formulario */}
      {mostrarFormulario && (
        <SalidaForm
          salidaEditar={salidaEnEdicion}
          onGuardar={handleGuardarSalida}
          onCancelar={handleCerrarForm}
          enviando={enviandoForm}
        />
      )}

      {/* Confirmación de eliminación */}
      {salidaAEliminar && (
        <div className="sheet-backdrop" role="presentation">
          <div
            className="sheet-modal sheet-modal--narrow"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <div className="sheet-headline">
              <span className="sheet-eyebrow sheet-eyebrow--danger">Acción irreversible</span>
              <h2 id="confirm-delete-title">¿Eliminar esta salida?</h2>
            </div>
            <p className="sheet-note">
              Se dará de baja la salida de <strong>{salidaAEliminar.empresa}</strong> hacia{' '}
              <strong>{salidaAEliminar.destino}</strong> programada en el sistema.
            </p>
            <footer className="sheet-actions">
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={() => setSalidaAEliminar(null)}
                disabled={eliminando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="apple-btn apple-btn--destructive"
                onClick={handleConfirmarEliminar}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando...' : 'Eliminar salida'}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Pie de página sobrio y tipográfico */}
      <footer className="site-footer">
        <div className="site-container site-footer__inner">
          <div className="footer-meta">
            <span className="footer-title">LanchaYa Iquitos</span>
            <span className="footer-sub">Información fluvial abierta · Loreto</span>
          </div>
          <div className="footer-ports">
            <span>Puertos monitoreados: Productores · Henry · Masusa · Bellavista Nanay</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
