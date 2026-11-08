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

const FILTROS_INICIALES = {
  destino: '',
  fecha: '',
  tipo: '',
  busqueda: ''
};

export default function App() {
  const [salidas, setSalidas] = useState([]);
  const [destinos, setDestinos] = useState([]);
  const [filtros, setFiltros] = useState(FILTROS_INICIALES);
  const [cargando, setCargando] = useState(true);
  const [errorConexion, setErrorConexion] = useState('');

  // Estados para formulario (crear / editar)
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [salidaEnEdicion, setSalidaEnEdicion] = useState(null);
  const [enviandoFormulario, setEnviandoFormulario] = useState(false);

  // Estado para modal de confirmación de eliminación
  const [salidaAEliminar, setSalidaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  // Notificación breve de éxito
  const [mensajeExito, setMensajeExito] = useState('');

  const mostrarToast = (texto) => {
    setMensajeExito(texto);
    setTimeout(() => {
      setMensajeExito('');
    }, 3500);
  };

  const cargarDestinos = useCallback(async () => {
    try {
      const listaDestinos = await obtenerDestinos();
      setDestinos(listaDestinos);
    } catch (err) {
      console.error('Error al cargar destinos:', err);
    }
  }, []);

  const cargarSalidas = useCallback(async () => {
    setCargando(true);
    setErrorConexion('');
    try {
      const datos = await obtenerSalidas(filtros);
      // Asegurar orden por fecha más próxima
      const ordenadas = [...datos].sort(
        (a, b) => new Date(a.fechaHora) - new Date(b.fechaHora)
      );
      setSalidas(ordenadas);
    } catch (err) {
      console.error('Error al obtener salidas:', err);
      setErrorConexion(
        'No se pudo conectar con el servidor de LanchaYa (http://localhost:3000). Verifica que el backend esté en ejecución.'
      );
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
    setFiltros((prev) => ({
      ...prev,
      [campo]: valor
    }));
  };

  const handleLimpiarFiltros = () => {
    setFiltros(FILTROS_INICIALES);
  };

  const handleAbrirNuevo = () => {
    setSalidaEnEdicion(null);
    setMostrarFormulario(true);
  };

  const handleAbrirEditar = (salida) => {
    setSalidaEnEdicion(salida);
    setMostrarFormulario(true);
  };

  const handleCerrarFormulario = () => {
    setMostrarFormulario(false);
    setSalidaEnEdicion(null);
  };

  const handleGuardarSalida = async (datosSalida) => {
    setEnviandoFormulario(true);
    try {
      if (salidaEnEdicion) {
        await actualizarSalida(salidaEnEdicion.id, datosSalida);
        mostrarToast(`Salida hacia ${datosSalida.destino} actualizada correctamente.`);
      } else {
        await crearSalida(datosSalida);
        mostrarToast(`Nueva salida hacia ${datosSalida.destino} registrada con éxito.`);
      }
      setMostrarFormulario(false);
      setSalidaEnEdicion(null);
      await Promise.all([cargarSalidas(), cargarDestinos()]);
    } finally {
      setEnviandoFormulario(false);
    }
  };

  const handleSolicitarEliminar = (salida) => {
    setSalidaAEliminar(salida);
  };

  const handleConfirmarEliminar = async () => {
    if (!salidaAEliminar) return;
    setEliminando(true);
    try {
      await eliminarSalida(salidaAEliminar.id);
      mostrarToast(
        `Salida de ${salidaAEliminar.empresa} hacia ${salidaAEliminar.destino} eliminada.`
      );
      setSalidaAEliminar(null);
      await Promise.all([cargarSalidas(), cargarDestinos()]);
    } catch (err) {
      alert(
        err.response?.data?.error ||
          'No se pudo eliminar la salida. Intenta nuevamente.'
      );
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="app-layout">
      {/* Encabezado Principal */}
      <header className="hero-header">
        <div className="contenedor hero-contenido">
          <div className="hero-texto">
            <span className="hero-tag">🌊 Transporte Fluvial Amazónico · Iquitos</span>
            <h1>LanchaYa Iquitos</h1>
            <p>
              Consulta horarios, puertos de embarque, precios y cupos de lanchas, rápidos y
              deslizadores hacia Nauta, Requena, Yurimaguas, Pucallpa, Santa Rosa y toda la
              cuenca amazónica.
            </p>
          </div>
          <div className="hero-accion">
            <button
              type="button"
              className="btn-publicar"
              onClick={handleAbrirNuevo}
            >
              ➕ Publicar Salida
            </button>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="contenedor contenido-principal">
        {mensajeExito && (
          <div className="toast-exito" role="status">
            ✅ {mensajeExito}
          </div>
        )}

        <Filtros
          filtros={filtros}
          destinos={destinos}
          onChangeFiltro={handleChangeFiltro}
          onLimpiarFiltros={handleLimpiarFiltros}
          totalResultados={salidas.length}
        />

        {/* Leyenda de disponibilidad de cupos */}
        <div className="leyenda-cupos" aria-label="Leyenda de colores de cupos">
          <span className="leyenda-titulo">Semáforo de cupos:</span>
          <span className="leyenda-item">
            <span className="dot dot-verde" /> +20 disponibles
          </span>
          <span className="leyenda-item">
            <span className="dot dot-amarillo" /> 8 a 20 disponibles
          </span>
          <span className="leyenda-item">
            <span className="dot dot-rojo" /> Últimos cupos (&lt;8)
          </span>
        </div>

        {/* Estado 1: Cargando */}
        {cargando && (
          <div className="estado-panel" role="status">
            <div className="spinner" aria-hidden="true" />
            <h3>Consultando salidas fluviales en los puertos...</h3>
            <p>Obteniendo programación actualizada desde Iquitos</p>
          </div>
        )}

        {/* Estado 2: Error de conexión */}
        {!cargando && errorConexion && (
          <div className="estado-panel estado-error" role="alert">
            <span className="estado-icono" aria-hidden="true">📡</span>
            <h3>Error de conexión con el servidor</h3>
            <p>{errorConexion}</p>
            <button
              type="button"
              className="btn-primario"
              onClick={() => {
                cargarDestinos();
                cargarSalidas();
              }}
            >
              🔄 Reintentar conexión
            </button>
          </div>
        )}

        {/* Estado 3: Lista vacía */}
        {!cargando && !errorConexion && salidas.length === 0 && (
          <div className="estado-panel estado-vacio">
            <span className="estado-icono" aria-hidden="true">🛶</span>
            <h3>No se encontraron salidas con estos filtros</h3>
            <p>
              Prueba cambiando el destino, la fecha o limpiando los filtros de búsqueda, o
              registra una nueva salida fluvial.
            </p>
            <div className="estado-vacio__botones">
              <button
                type="button"
                className="btn-secundario"
                onClick={handleLimpiarFiltros}
              >
                Limpiar filtros
              </button>
              <button
                type="button"
                className="btn-primario"
                onClick={handleAbrirNuevo}
              >
                ➕ Registrar salida
              </button>
            </div>
          </div>
        )}

        {/* Listado de tarjetas */}
        {!cargando && !errorConexion && salidas.length > 0 && (
          <section className="salidas-grid" aria-label="Listado de salidas fluviales">
            {salidas.map((salida) => (
              <SalidaCard
                key={salida.id}
                salida={salida}
                onEditar={handleAbrirEditar}
                onEliminar={handleSolicitarEliminar}
              />
            ))}
          </section>
        )}
      </main>

      {/* Modal de Formulario (Crear / Editar) */}
      {mostrarFormulario && (
        <SalidaForm
          salidaEditar={salidaEnEdicion}
          onGuardar={handleGuardarSalida}
          onCancelar={handleCerrarFormulario}
          enviando={enviandoFormulario}
        />
      )}

      {/* Modal de Confirmación para Eliminar */}
      {salidaAEliminar && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="eliminar-titulo"
        >
          <div className="modal-card modal-confirmacion">
            <h2 id="eliminar-titulo">⚠️ Confirmar eliminación</h2>
            <p>
              ¿Estás seguro de que deseas eliminar la salida de{' '}
              <strong>{salidaAEliminar.empresa}</strong> ({salidaAEliminar.embarcacion}) con
              destino a <strong>{salidaAEliminar.destino}</strong>?
            </p>
            <p className="confirmacion-nota">Esta acción no se puede deshacer.</p>
            <div className="form-acciones">
              <button
                type="button"
                className="btn-secundario"
                onClick={() => setSalidaAEliminar(null)}
                disabled={eliminando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-peligro"
                onClick={handleConfirmarEliminar}
                disabled={eliminando}
              >
                {eliminando ? 'Eliminando...' : 'Sí, eliminar salida'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pie de página */}
      <footer className="app-footer">
        <div className="contenedor">
          <p>
            <strong>LanchaYa Iquitos</strong> · Información centralizada de puertos Henry,
            Masusa, Productores y Bellavista Nanay.
          </p>
        </div>
      </footer>
    </div>
  );
}

