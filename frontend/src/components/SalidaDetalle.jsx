import React, { useState, useEffect, useCallback } from 'react';
import {
  obtenerReservasPorSalida,
  crearReserva,
  cancelarReserva
} from '../services/api';
import {
  IconArrowLeft,
  IconArrowRight,
  IconShare,
  IconTrash
} from './Icons';

const ESTADO_META = {
  programada: { label: 'Programada', className: 'estado-badge--programada' },
  abordando: { label: 'Abordando', className: 'estado-badge--abordando' },
  zarpó: { label: 'Zarpó', className: 'estado-badge--zarpo' },
  cancelada: { label: 'Cancelada', className: 'estado-badge--cancelada' }
};

function calcularTiempoRestante(isoFechaHora) {
  const destinoMs = new Date(isoFechaHora).getTime();
  const ahoraMs = Date.now();
  const diff = destinoMs - ahoraMs;

  if (Number.isNaN(destinoMs) || diff <= 0) {
    return { expirado: true, dias: 0, horas: 0, minutos: 0, segundos: 0 };
  }

  const dias = Math.floor(diff / (1000 * 60 * 60 * 24));
  const horas = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutos = Math.floor((diff / 1000 / 60) % 60);
  const segundos = Math.floor((diff / 1000) % 60);

  return { expirado: false, dias, horas, minutos, segundos };
}

export default function SalidaDetalle({
  salida,
  onVolver,
  onRecargarSalidas,
  onCambiarEstado,
  onToast
}) {
  const [reservas, setReservas] = useState([]);
  const [cargandoReservas, setCargandoReservas] = useState(true);
  const [countdown, setCountdown] = useState(() => calcularTiempoRestante(salida.fechaHora));

  const [formReserva, setFormReserva] = useState({
    nombre: '',
    dni: '',
    telefono: '',
    cantidad: 1
  });
  const [erroresForm, setErroresForm] = useState({});
  const [errorApi, setErrorApi] = useState('');
  const [enviandoReserva, setEnviandoReserva] = useState(false);
  const [codigoGenerado, setCodigoGenerado] = useState(null);

  const [reservaACancelar, setReservaACancelar] = useState(null);
  const [cancelando, setCancelando] = useState(false);

  const cargarReservas = useCallback(async () => {
    setCargandoReservas(true);
    try {
      const data = await obtenerReservasPorSalida(salida.id);
      setReservas(data);
    } catch (err) {
      console.error('Error al cargar reservas de la salida:', err);
    } finally {
      setCargandoReservas(false);
    }
  }, [salida.id]);

  useEffect(() => {
    cargarReservas();
  }, [cargarReservas]);

  useEffect(() => {
    setCountdown(calcularTiempoRestante(salida.fechaHora));
    const timer = setInterval(() => {
      setCountdown(calcularTiempoRestante(salida.fechaHora));
    }, 1000);
    return () => clearInterval(timer);
  }, [salida.fechaHora]);

  const disp = Math.max(0, Number(salida.cupos) || 0);
  const tot = Math.max(Number(salida.cuposTotales) || disp || 30, disp, 1);
  const pctDisponible = Math.round((disp / tot) * 100);
  const pctOcupado = Math.min(100, Math.max(0, 100 - pctDisponible));

  let barClass = 'bar-fill--danger';
  if (pctDisponible > 50) {
    barClass = 'bar-fill--positive';
  } else if (pctDisponible >= 20) {
    barClass = 'bar-fill--warning';
  }

  const estadoActual = (salida.estado || 'programada').toLowerCase();
  const estadoInfo = ESTADO_META[estadoActual] || ESTADO_META.programada;
  const noAceptaReservas = estadoActual === 'zarpó' || estadoActual === 'cancelada' || disp <= 0;

  const fechaObj = new Date(salida.fechaHora);
  const fechaTexto = fechaObj.toLocaleDateString('es-PE', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
  const horaTexto = fechaObj.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const mensajeWhatsApp = `LanchaYa Iquitos - Salida hacia ${salida.destino}\nEmbarcacion: ${salida.embarcacion} (${salida.empresa})\nPuerto: ${salida.puerto}\nFecha y hora: ${fechaTexto}, ${horaTexto}\nTarifa: S/ ${Number(salida.precio).toFixed(2)}\nCupos disponibles: ${disp}`;
  const urlWhatsApp = `https://wa.me/?text=${encodeURIComponent(mensajeWhatsApp)}`;

  const validarReserva = () => {
    const errs = {};
    if (!formReserva.nombre.trim()) errs.nombre = 'Ingresa el nombre del pasajero';
    if (!/^\d{8}$/.test(formReserva.dni.trim())) errs.dni = 'El DNI debe tener 8 dígitos';
    if (!formReserva.telefono.trim() || formReserva.telefono.trim().length < 6) {
      errs.telefono = 'Ingresa un teléfono válido';
    }
    const cant = Number(formReserva.cantidad);
    if (!cant || cant <= 0 || cant > disp) {
      errs.cantidad = `Ingresa entre 1 y ${disp}`;
    }
    setErroresForm(errs);
    return Object.keys(errs).length === 0;
  };

  const handleReservar = async (e) => {
    e.preventDefault();
    setErrorApi('');
    if (!validarReserva()) return;

    setEnviandoReserva(true);
    try {
      const nueva = await crearReserva(salida.id, {
        nombre: formReserva.nombre.trim(),
        dni: formReserva.dni.trim(),
        telefono: formReserva.telefono.trim(),
        cantidad: Number(formReserva.cantidad)
      });

      setCodigoGenerado(nueva);
      setFormReserva({ nombre: '', dni: '', telefono: '', cantidad: 1 });
      onToast(`Reserva registrada (${nueva.codigo})`, 'success');
      await Promise.all([cargarReservas(), onRecargarSalidas()]);
    } catch (err) {
      const msg =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        'No se pudo procesar la reserva.';
      setErrorApi(String(msg));
      onToast(String(msg), 'error');
    } finally {
      setEnviandoReserva(false);
    }
  };

  const handleConfirmarCancelacion = async () => {
    if (!reservaACancelar) return;
    setCancelando(true);
    try {
      await cancelarReserva(reservaACancelar.id);
      onToast(`Reserva ${reservaACancelar.codigo} cancelada`, 'success');
      setReservaACancelar(null);
      await Promise.all([cargarReservas(), onRecargarSalidas()]);
    } catch (err) {
      onToast(err.response?.data?.mensaje || 'Error al cancelar la reserva', 'error');
    } finally {
      setCancelando(false);
    }
  };

  return (
    <div className="detail-view">
      <div className="detail-topbar">
        <button type="button" className="apple-btn apple-btn--secondary apple-btn--sm" onClick={onVolver}>
          <IconArrowLeft size={14} />
          <span>Salidas</span>
        </button>

        <div className="detail-topbar__actions">
          <a
            href={urlWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className="apple-btn apple-btn--secondary apple-btn--sm"
          >
            <IconShare size={14} />
            <span>Compartir por WhatsApp</span>
          </a>
        </div>
      </div>

      <div className="detail-grid">
        <section className="detail-main-card">
          <header className="detail-header">
            <div>
              <div className="boat-badges-row" style={{ marginBottom: '8px' }}>
                <span className="boat-badge">{salida.tipo}</span>
                <span className={`estado-badge ${estadoInfo.className}`}>{estadoInfo.label}</span>
              </div>
              <h2 className="detail-title">{salida.embarcacion}</h2>
              <p className="detail-subtitle">{salida.empresa}</p>
            </div>

            <div className="detail-price-box">
              <span className="detail-price-label">Tarifa por pasajero</span>
              <div className="boat-price">
                <span className="boat-price__currency">S/</span>
                <span className="boat-price__value">{Number(salida.precio).toFixed(2)}</span>
              </div>
            </div>
          </header>

          <div className="boat-journey detail-journey">
            <div className="journey-stop journey-stop--origin">
              <span className="journey-label">Puerto de salida</span>
              <strong className="journey-name">{salida.puerto}</strong>
            </div>

            <div className="journey-connector" aria-hidden="true">
              <IconArrowRight size={15} className="journey-arrow" />
            </div>

            <div className="journey-stop journey-stop--dest">
              <span className="journey-label">Destino</span>
              <strong className="journey-name">{salida.destino}</strong>
            </div>
          </div>

          <div className="countdown-banner">
            <div className="countdown-banner__info">
              <span className="countdown-eyebrow">Salida programada</span>
              <span className="countdown-date">
                {fechaTexto} · {horaTexto} ({salida.duracionHoras} h de viaje)
              </span>
            </div>

            {estadoActual === 'cancelada' ? (
              <div className="countdown-status countdown-status--danger">Cancelada</div>
            ) : estadoActual === 'zarpó' || countdown.expirado ? (
              <div className="countdown-status">En ruta / Zarpó</div>
            ) : (
              <div className="countdown-boxes">
                <div className="cd-box">
                  <strong>{String(countdown.dias).padStart(2, '0')}</strong>
                  <span>días</span>
                </div>
                <div className="cd-box">
                  <strong>{String(countdown.horas).padStart(2, '0')}</strong>
                  <span>hrs</span>
                </div>
                <div className="cd-box">
                  <strong>{String(countdown.minutos).padStart(2, '0')}</strong>
                  <span>min</span>
                </div>
                <div className="cd-box">
                  <strong>{String(countdown.segundos).padStart(2, '0')}</strong>
                  <span>seg</span>
                </div>
              </div>
            )}
          </div>

          <div className="detail-capacity-section">
            <div className="capacity-bar-header">
              <strong>{disp} de {tot} cupos disponibles</strong>
              <span className="capacity-pct">{pctDisponible}% libre ({pctOcupado}% ocupado)</span>
            </div>
            <div className="capacity-track capacity-track--lg">
              <div
                className={`capacity-fill ${barClass}`}
                style={{ width: `${Math.max(4, pctDisponible)}%` }}
              />
            </div>
          </div>

          <div className="detail-state-control">
            <span className="filter-label">Estado de la salida</span>
            <div className="segmented-group">
              {['programada', 'abordando', 'zarpó', 'cancelada'].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`segmented-item ${estadoActual === st ? 'is-active' : ''}`}
                  onClick={() => onCambiarEstado(salida.id, st)}
                >
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="detail-reservations-list">
            <h3 className="section-subheadline">
              Reservas registradas ({reservas.length})
            </h3>
            {cargandoReservas ? (
              <p className="status-desc">Cargando reservas...</p>
            ) : reservas.length === 0 ? (
              <p className="status-desc">No hay reservas registradas en esta salida.</p>
            ) : (
              <div className="table-responsive">
                <table className="apple-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Pasajero</th>
                      <th>DNI</th>
                      <th>Pasajes</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservas.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="code-pill">{r.codigo}</span>
                        </td>
                        <td>
                          <strong>{r.nombre}</strong>
                          <div className="table-sub">{r.telefono}</div>
                        </td>
                        <td>{r.dni}</td>
                        <td>{r.cantidad}</td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="action-btn action-btn--destructive"
                            onClick={() => setReservaACancelar(r)}
                          >
                            <IconTrash size={12} />
                            <span>Cancelar</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <aside className="detail-sidebar-card">
          <div className="sheet-headline" style={{ marginBottom: '16px' }}>
            <h3>Reservar cupos</h3>
            <p className="detail-subtitle">Reserva sin pago anticipado</p>
          </div>

          {codigoGenerado && (
            <div className="ticket-success-card" role="status">
              <span className="ticket-success-card__tag">Reserva confirmada</span>
              <p className="ticket-success-card__code">{codigoGenerado.codigo}</p>
              <p className="ticket-success-card__desc">
                Presenta este código en <strong>{salida.puerto}</strong> antes del embarque.
              </p>
              <div className="ticket-success-card__meta">
                <span>Pasajero: {codigoGenerado.nombre}</span>
                <span>{codigoGenerado.cantidad} pasaje(s) · Total S/ {(Number(salida.precio) * codigoGenerado.cantidad).toFixed(2)}</span>
              </div>
            </div>
          )}

          {noAceptaReservas ? (
            <div className="notice-banner notice-banner--error" style={{ margin: '12px 0' }}>
              {disp <= 0
                ? 'No quedan cupos disponibles en esta salida.'
                : `No se aceptan reservas porque la salida está en estado "${salida.estado}".`}
            </div>
          ) : (
            <form onSubmit={handleReservar} className="reserve-form" noValidate>
              {errorApi && (
                <div className="notice-banner notice-banner--error" style={{ margin: '0 0 12px' }}>
                  {errorApi}
                </div>
              )}

              <div className="field-item">
                <label htmlFor="res-nombre" className="field-label">Nombre completo</label>
                <input
                  id="res-nombre"
                  type="text"
                  placeholder="Nombre y apellidos"
                  value={formReserva.nombre}
                  onChange={(e) => setFormReserva({ ...formReserva, nombre: e.target.value })}
                  className={`apple-input ${erroresForm.nombre ? 'is-invalid' : ''}`}
                />
                {erroresForm.nombre && <span className="field-error">{erroresForm.nombre}</span>}
              </div>

              <div className="field-item">
                <label htmlFor="res-dni" className="field-label">DNI (8 dígitos)</label>
                <input
                  id="res-dni"
                  type="text"
                  maxLength={8}
                  placeholder="Documento de identidad"
                  value={formReserva.dni}
                  onChange={(e) => setFormReserva({ ...formReserva, dni: e.target.value.replace(/\D/g, '') })}
                  className={`apple-input ${erroresForm.dni ? 'is-invalid' : ''}`}
                />
                {erroresForm.dni && <span className="field-error">{erroresForm.dni}</span>}
              </div>

              <div className="field-item">
                <label htmlFor="res-tel" className="field-label">Teléfono</label>
                <input
                  id="res-tel"
                  type="tel"
                  placeholder="Número de celular"
                  value={formReserva.telefono}
                  onChange={(e) => setFormReserva({ ...formReserva, telefono: e.target.value })}
                  className={`apple-input ${erroresForm.telefono ? 'is-invalid' : ''}`}
                />
                {erroresForm.telefono && <span className="field-error">{erroresForm.telefono}</span>}
              </div>

              <div className="field-item">
                <label htmlFor="res-cantidad" className="field-label">
                  Cantidad de pasajes (máx. {disp})
                </label>
                <input
                  id="res-cantidad"
                  type="number"
                  min={1}
                  max={disp}
                  value={formReserva.cantidad}
                  onChange={(e) => setFormReserva({ ...formReserva, cantidad: e.target.value })}
                  className={`apple-input ${erroresForm.cantidad ? 'is-invalid' : ''}`}
                />
                {erroresForm.cantidad && <span className="field-error">{erroresForm.cantidad}</span>}
              </div>

              <div className="reserve-summary">
                <span>Total estimado</span>
                <strong>
                  S/ {(Number(salida.precio) * (Number(formReserva.cantidad) || 0)).toFixed(2)}
                </strong>
              </div>

              <button
                type="submit"
                className="apple-btn apple-btn--primary"
                style={{ width: '100%' }}
                disabled={enviandoReserva}
              >
                <span>{enviandoReserva ? 'Reservando...' : 'Confirmar reserva'}</span>
              </button>
            </form>
          )}
        </aside>
      </div>

      {reservaACancelar && (
        <div className="sheet-backdrop" role="presentation">
          <div className="sheet-modal sheet-modal--narrow" role="dialog" aria-modal="true">
            <div className="sheet-headline">
              <h2>¿Cancelar reserva {reservaACancelar.codigo}?</h2>
            </div>
            <p className="sheet-note">
              Se cancelará la reserva de <strong>{reservaACancelar.nombre}</strong> y se devolverán{' '}
              <strong>{reservaACancelar.cantidad} cupo(s)</strong> a la salida.
            </p>
            <footer className="sheet-actions">
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={() => setReservaACancelar(null)}
                disabled={cancelando}
              >
                Volver
              </button>
              <button
                type="button"
                className="apple-btn apple-btn--destructive"
                onClick={handleConfirmarCancelacion}
                disabled={cancelando}
              >
                {cancelando ? 'Cancelando...' : 'Cancelar reserva'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
