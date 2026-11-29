import React, { useState, useEffect, useCallback } from 'react';
import {
  obtenerSalidas,
  obtenerSalidaPorId,
  obtenerDestinos,
  obtenerEmpresas,
  crearSalida,
  actualizarSalida,
  cambiarEstadoSalida,
  eliminarSalida
} from './services/api';
import SalidaCard from './components/SalidaCard';
import Filtros from './components/Filtros';
import SalidaForm from './components/SalidaForm';
import SalidaDetalle from './components/SalidaDetalle';
import EmpresasView from './components/EmpresasView';
import ReservaConsulta from './components/ReservaConsulta';
import PanelEstadisticas from './components/PanelEstadisticas';
import EstimarTiempo from './pages/EstimarTiempo';
import ClasificarFoto from './pages/ClasificarFoto';
import {
  IconPlus,
  IconMoon,
  IconSun,
  IconArrowLeft,
  IconArrowRight
} from './components/Icons';

const STORAGE_KEY_FILTROS = 'lanchaya_filtros_v2';
const STORAGE_KEY_THEME = 'lanchaya_dark_mode';

const FILTROS_DEFAULT = {
  destino: '',
  fecha: '',
  tipo: '',
  q: '',
  precioMin: '',
  precioMax: '',
  orden: 'fecha',
  dir: 'asc',
  rango: '',
  empresaId: ''
};

function cargarFiltrosGuardados() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_FILTROS);
    if (!raw) return FILTROS_DEFAULT;
    return { ...FILTROS_DEFAULT, ...JSON.parse(raw) };
  } catch (_) {
    return FILTROS_DEFAULT;
  }
}

export default function App() {
  const [vistaActiva, setVistaActiva] = useState('salidas');
  const [salidaSeleccionada, setSalidaSeleccionada] = useState(null);

  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_THEME) === 'true';
    } catch (_) {
      return false;
    }
  });

  const [salidas, setSalidas] = useState([]);
  const [totalResultados, setTotalResultados] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const limit = 6;

  const [destinos, setDestinos] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [filtros, setFiltros] = useState(cargarFiltrosGuardados);

  const [cargando, setCargando] = useState(true);
  const [errorConexion, setErrorConexion] = useState('');

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [salidaEnEdicion, setSalidaEnEdicion] = useState(null);
  const [enviandoForm, setEnviandoForm] = useState(false);

  const [salidaAEliminar, setSalidaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const [toast, setToast] = useState(null);

  const triggerToast = useCallback((msg, tone = 'success') => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, String(darkMode));
    } catch (_) {}
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FILTROS, JSON.stringify(filtros));
    } catch (_) {}
  }, [filtros]);

  const cargarDestinos = useCallback(async () => {
    try {
      const data = await obtenerDestinos();
      setDestinos(data);
    } catch (err) {
      console.error('Error al obtener destinos:', err);
    }
  }, []);

  const cargarEmpresas = useCallback(async () => {
    try {
      const data = await obtenerEmpresas();
      setEmpresas(data);
    } catch (err) {
      console.error('Error al obtener empresas:', err);
    }
  }, []);

  const cargarSalidas = useCallback(async () => {
    setCargando(true);
    setErrorConexion('');
    try {
      const res = await obtenerSalidas({
        ...filtros,
        page,
        limit
      });
      setSalidas(res.items);
      setTotalResultados(res.total);
      setTotalPages(res.totalPages);

      if (salidaSeleccionada) {
        try {
          const actualizada = await obtenerSalidaPorId(salidaSeleccionada.id);
          setSalidaSeleccionada(actualizada);
        } catch (_) {}
      }
    } catch (err) {
      console.error('Error de conexión:', err);
      setErrorConexion('No fue posible conectar con el servidor en http://localhost:3000.');
    } finally {
      setCargando(false);
    }
  }, [filtros, page, limit, salidaSeleccionada?.id]);

  useEffect(() => {
    cargarDestinos();
    cargarEmpresas();
  }, [cargarDestinos, cargarEmpresas]);

  useEffect(() => {
    cargarSalidas();
  }, [cargarSalidas]);

  const handleChangeFiltro = (campo, valor) => {
    setPage(1);
    setFiltros((prev) => ({ ...prev, [campo]: valor }));
  };

  const handleLimpiarFiltros = () => {
    setPage(1);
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
        triggerToast(`Salida hacia ${payload.destino} actualizada`, 'success');
      } else {
        await crearSalida(payload);
        triggerToast(`Salida hacia ${payload.destino} registrada`, 'success');
      }
      setMostrarFormulario(false);
      setSalidaEnEdicion(null);
      await Promise.all([cargarSalidas(), cargarDestinos(), cargarEmpresas()]);
    } finally {
      setEnviandoForm(false);
    }
  };

  const handleCambiarEstado = async (idSalida, nuevoEstado) => {
    try {
      const actualizada = await cambiarEstadoSalida(idSalida, nuevoEstado);
      triggerToast(`Estado cambiado a ${actualizada.estado}`, 'success');
      if (salidaSeleccionada && salidaSeleccionada.id === idSalida) {
        setSalidaSeleccionada(actualizada);
      }
      await cargarSalidas();
    } catch (err) {
      triggerToast(err.response?.data?.mensaje || 'No se pudo cambiar el estado', 'error');
    }
  };

  const handleConfirmarEliminar = async () => {
    if (!salidaAEliminar) return;
    setEliminando(true);
    try {
      await eliminarSalida(salidaAEliminar.id);
      triggerToast(`Salida hacia ${salidaAEliminar.destino} eliminada`, 'success');
      setSalidaAEliminar(null);
      await Promise.all([cargarSalidas(), cargarDestinos(), cargarEmpresas()]);
    } catch (err) {
      triggerToast(err.response?.data?.mensaje || 'No se pudo eliminar el registro.', 'error');
    } finally {
      setEliminando(false);
    }
  };

  const handleVerDetalleSalida = async (salida) => {
    try {
      const fresca = await obtenerSalidaPorId(salida.id);
      setSalidaSeleccionada(fresca);
    } catch (_) {
      setSalidaSeleccionada(salida);
    }
    setVistaActiva('detalle');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerSalidasDeEmpresa = (emp) => {
    setFiltros({
      ...FILTROS_DEFAULT,
      empresaId: String(emp.id)
    });
    setPage(1);
    setVistaActiva('salidas');
    triggerToast(`Mostrando salidas de ${emp.razonSocial}`, 'success');
  };

  const empresaFiltradaActual = filtros.empresaId
    ? empresas.find((e) => String(e.id) === String(filtros.empresaId))
    : null;

  return (
    <div className="site-wrapper">
      {/* Barra de navegación global estilo Apple */}
      <header className="site-nav">
        <div className="site-nav__inner">
          <div
            className="site-brand"
            style={{ cursor: 'pointer' }}
            onClick={() => setVistaActiva('salidas')}
          >
            <span className="site-brand__title">LanchaYa</span>
            <span className="site-brand__divider">/</span>
            <span className="site-brand__region">Iquitos</span>
          </div>

          <nav className="main-tabs" aria-label="Navegación principal">
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'salidas' || vistaActiva === 'detalle' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('salidas')}
            >
              Salidas
            </button>
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'empresas' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('empresas')}
            >
              Empresas
            </button>
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'reservas' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('reservas')}
            >
              Consultar Reserva
            </button>
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'panel' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('panel')}
            >
              Estadísticas
            </button>
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'estimar' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('estimar')}
            >
              Estimar tiempo
            </button>
            <button
              type="button"
              className={`nav-tab ${vistaActiva === 'clasificar' ? 'is-active' : ''}`}
              onClick={() => setVistaActiva('clasificar')}
            >
              Clasificar foto
            </button>
          </nav>

          <div className="site-nav__actions">
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setDarkMode((prev) => !prev)}
              title={darkMode ? 'Modo claro' : 'Modo oscuro'}
              aria-label="Cambiar apariencia"
            >
              {darkMode ? <IconSun size={15} /> : <IconMoon size={15} />}
            </button>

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

      {/* Cabecera tipográfica limpia estilo Apple */}
      {vistaActiva === 'salidas' && (
        <section className="hero-section">
          <div className="site-container">
            <div className="hero-header">
              <div className="hero-text-block">
                <h1 className="hero-title">Salidas fluviales de Iquitos.</h1>
                <p className="hero-subtitle">
                  Horarios, tarifas y disponibilidad desde Productores, Henry, Masusa y Bellavista Nanay.
                </p>
              </div>
              <div className="hero-meta">
                <span>{destinos.length} destinos activos</span>
                <span className="hero-meta__dot">·</span>
                <span>{empresas.length} empresas operadoras</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {toast && (
        <div
          className={`apple-toast ${toast.tone === 'error' ? 'apple-toast--error' : ''}`}
          role="status"
        >
          <span className={`toast-dot ${toast.tone === 'error' ? 'toast-dot--error' : ''}`} />
          <span>{toast.msg}</span>
        </div>
      )}

      <main className="site-container main-content">
        {vistaActiva === 'salidas' && (
          <>
            {empresaFiltradaActual && (
              <div className="empresa-filter-banner">
                <span>
                  Salidas operadas por <strong>{empresaFiltradaActual.razonSocial}</strong> (RUC {empresaFiltradaActual.ruc})
                </span>
                <button
                  type="button"
                  className="text-link-action"
                  onClick={() => handleChangeFiltro('empresaId', '')}
                >
                  Ver todas las empresas
                </button>
              </div>
            )}

            <Filtros
              filtros={filtros}
              destinos={destinos}
              onChangeFiltro={handleChangeFiltro}
              onLimpiarFiltros={handleLimpiarFiltros}
              totalResultados={totalResultados}
            />

            {cargando && (
              <div className="apple-status-box" role="status">
                <div className="apple-spinner" />
                <p className="status-desc">Cargando salidas...</p>
              </div>
            )}

            {!cargando && errorConexion && (
              <div className="apple-status-box apple-status-box--error" role="alert">
                <h2 className="status-title">Sin conexión con el servidor</h2>
                <p className="status-desc">{errorConexion}</p>
                <button
                  type="button"
                  className="apple-btn apple-btn--secondary"
                  onClick={() => {
                    cargarDestinos();
                    cargarEmpresas();
                    cargarSalidas();
                  }}
                >
                  Reintentar
                </button>
              </div>
            )}

            {!cargando && !errorConexion && salidas.length === 0 && (
              <div className="apple-status-box">
                <h2 className="status-title">No hay salidas disponibles</h2>
                <p className="status-desc">
                  Ninguna salida coincide con los filtros seleccionados.
                </p>
                <div className="status-actions">
                  <button
                    type="button"
                    className="apple-btn apple-btn--ghost"
                    onClick={handleLimpiarFiltros}
                  >
                    Restablecer filtros
                  </button>
                  <button
                    type="button"
                    className="apple-btn apple-btn--secondary"
                    onClick={handleAbrirNuevo}
                  >
                    Nueva salida
                  </button>
                </div>
              </div>
            )}

            {!cargando && !errorConexion && salidas.length > 0 && (
              <>
                <section className="boat-grid" aria-label="Programación de salidas fluviales">
                  {salidas.map((salida) => (
                    <SalidaCard
                      key={salida.id}
                      salida={salida}
                      onVerDetalle={handleVerDetalleSalida}
                      onCambiarEstado={handleCambiarEstado}
                      onEditar={handleAbrirEditar}
                      onEliminar={setSalidaAEliminar}
                    />
                  ))}
                </section>

                <div className="pagination-bar" aria-label="Paginación de salidas">
                  <button
                    type="button"
                    className="apple-btn apple-btn--secondary apple-btn--sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <IconArrowLeft size={14} />
                    <span>Anterior</span>
                  </button>

                  <span className="pagination-info">
                    Página {page} de {totalPages} ({totalResultados} salidas)
                  </span>

                  <button
                    type="button"
                    className="apple-btn apple-btn--secondary apple-btn--sm"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    <span>Siguiente</span>
                    <IconArrowRight size={14} />
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {vistaActiva === 'detalle' && salidaSeleccionada && (
          <SalidaDetalle
            salida={salidaSeleccionada}
            onVolver={() => setVistaActiva('salidas')}
            onRecargarSalidas={cargarSalidas}
            onCambiarEstado={handleCambiarEstado}
            onToast={triggerToast}
          />
        )}

        {vistaActiva === 'empresas' && (
          <EmpresasView
            empresas={empresas}
            onRecargarEmpresas={async () => {
              await Promise.all([cargarEmpresas(), cargarSalidas()]);
            }}
            onVerSalidasEmpresa={handleVerSalidasDeEmpresa}
            onToast={triggerToast}
          />
        )}

        {vistaActiva === 'reservas' && (
          <ReservaConsulta
            onRecargarSalidas={cargarSalidas}
            onVerSalida={handleVerDetalleSalida}
            onToast={triggerToast}
          />
        )}

        {vistaActiva === 'panel' && <PanelEstadisticas />}

        {vistaActiva === 'estimar' && <EstimarTiempo />}

        {vistaActiva === 'clasificar' && <ClasificarFoto />}
      </main>

      {mostrarFormulario && (
        <SalidaForm
          salidaEditar={salidaEnEdicion}
          empresas={empresas}
          onGuardar={handleGuardarSalida}
          onCancelar={handleCerrarForm}
          enviando={enviandoForm}
        />
      )}

      {salidaAEliminar && (
        <div className="sheet-backdrop" role="presentation">
          <div
            className="sheet-modal sheet-modal--narrow"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
          >
            <div className="sheet-headline">
              <h2 id="confirm-delete-title">¿Eliminar esta salida?</h2>
            </div>
            <p className="sheet-note">
              Se eliminará la salida de <strong>{salidaAEliminar.empresa}</strong> hacia{' '}
              <strong>{salidaAEliminar.destino}</strong>. Esta acción no se puede deshacer.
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
                {eliminando ? 'Eliminando...' : 'Eliminar'}
              </button>
            </footer>
          </div>
        </div>
      )}

      <footer className="site-footer">
        <div className="site-container site-footer__inner">
          <div className="footer-meta">
            <span className="footer-title">LanchaYa Iquitos</span>
            <span className="footer-sub">Paul Brad Lachi Arroyo</span>
          </div>
          <div className="footer-ports">
            <span>Productores · Henry · Masusa · Bellavista Nanay</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
