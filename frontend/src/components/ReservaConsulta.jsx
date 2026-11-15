import React, { useState } from 'react';
import {
  consultarReservaPorCodigo,
  cancelarReserva
} from '../services/api';
import { IconSearch, IconTicket, IconTrash, IconArrowRight } from './Icons';

export default function ReservaConsulta({ onRecargarSalidas, onVerSalida, onToast }) {
  const [codigo, setCodigo] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState('');
  const [reserva, setReserva] = useState(null);
  const [confirmarCancelacion, setConfirmarCancelacion] = useState(false);
  const [cancelando, setCancelando] = useState(false);

  const handleBuscar = async (e) => {
    e.preventDefault();
    if (!codigo.trim()) {
      setError('Ingresa un código de reserva válido (ej. LY-4F7K2).');
      return;
    }

    setBuscando(true);
    setError('');
    setReserva(null);
    try {
      const data = await consultarReservaPorCodigo(codigo);
      setReserva(data);
    } catch (err) {
      const msg =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        `No se encontró una reserva con el código "${codigo.toUpperCase()}".`;
      setError(String(msg));
    } finally {
      setBuscando(false);
    }
  };

  const handleProbarEjemplo = async (codEjemplo) => {
    setCodigo(codEjemplo);
    setBuscando(true);
    setError('');
    try {
      const data = await consultarReservaPorCodigo(codEjemplo);
      setReserva(data);
    } catch (err) {
      setError('Esta reserva de ejemplo ya fue cancelada o no existe.');
      setReserva(null);
    } finally {
      setBuscando(false);
    }
  };

  const handleCancelar = async () => {
    if (!reserva) return;
    setCancelando(true);
    try {
      await cancelarReserva(reserva.id);
      onToast(`Reserva ${reserva.codigo} cancelada. Los cupos volvieron a la salida.`, 'success');
      setReserva(null);
      setConfirmarCancelacion(false);
      setCodigo('');
      if (onRecargarSalidas) await onRecargarSalidas();
    } catch (err) {
      onToast(err.response?.data?.mensaje || 'No se pudo cancelar la reserva.', 'error');
    } finally {
      setCancelando(false);
    }
  };

  return (
    <div className="consulta-reserva-container">
      <div className="consulta-card">
        <span className="sheet-eyebrow">Atención al pasajero</span>
        <h2 className="status-title" style={{ marginTop: '4px' }}>
          Consulta tu reserva por código
        </h2>
        <p className="status-desc" style={{ margin: '6px auto 20px' }}>
          Ingresa el código corto generado al reservar (ej. <code>LY-4F7K2</code>) para verificar el estado de tu embarcación, puerto de embarque o cancelar tus cupos.
        </p>

        <form onSubmit={handleBuscar} className="consulta-search-bar">
          <div className="filter-searchbox" style={{ maxWidth: '100%' }}>
            <IconSearch size={16} className="filter-searchbox__icon" />
            <input
              type="text"
              placeholder="Ej. LY-4F7K2"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              className="filter-searchbox__input"
              style={{ textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}
            />
          </div>
          <button type="submit" className="apple-btn apple-btn--primary" disabled={buscando}>
            {buscando ? 'Consultando...' : 'Buscar reserva'}
          </button>
        </form>

        <div className="quick-pills" style={{ justifyContent: 'center', marginTop: '12px' }}>
          <span className="filter-label" style={{ alignSelf: 'center' }}>Códigos de prueba:</span>
          {['LY-4F7K2', 'LY-9M2X8', 'LY-7B3N1'].map((cod) => (
            <button
              key={cod}
              type="button"
              className="quick-pill"
              onClick={() => handleProbarEjemplo(cod)}
            >
              {cod}
            </button>
          ))}
        </div>

        {error && (
          <div className="notice-banner notice-banner--error" style={{ margin: '20px 0 0' }}>
            {error}
          </div>
        )}

        {reserva && (
          <div className="reserva-result-box">
            <div className="reserva-result-header">
              <div>
                <span className="ticket-success-card__tag">Reserva activa</span>
                <h3 className="reserva-code-big">{reserva.codigo}</h3>
              </div>
              <div className="reserva-qty-badge">
                <IconTicket size={15} />
                <span>{reserva.cantidad} {reserva.cantidad === 1 ? 'pasaje' : 'pasajes'}</span>
              </div>
            </div>

            <div className="reserva-passenger-grid">
              <div>
                <span className="journey-label">Pasajero titular</span>
                <strong className="journey-name">{reserva.nombre}</strong>
              </div>
              <div>
                <span className="journey-label">Documento DNI</span>
                <strong className="journey-name">{reserva.dni}</strong>
              </div>
              <div>
                <span className="journey-label">Teléfono</span>
                <strong className="journey-name">{reserva.telefono}</strong>
              </div>
            </div>

            {reserva.salida && (
              <div className="reserva-trip-box">
                <div className="boat-journey" style={{ marginBottom: '12px' }}>
                  <div className="journey-stop journey-stop--origin">
                    <span className="journey-label">Puerto de salida</span>
                    <strong className="journey-name">{reserva.salida.puerto}</strong>
                  </div>
                  <div className="journey-connector">
                    <div className="journey-line"></div>
                    <IconArrowRight size={14} />
                  </div>
                  <div className="journey-stop journey-stop--dest">
                    <span className="journey-label">Destino</span>
                    <strong className="journey-name">{reserva.salida.destino}</strong>
                  </div>
                </div>

                <div className="reserva-passenger-grid">
                  <div>
                    <span className="journey-label">Embarcación / Operador</span>
                    <strong className="journey-name">
                      {reserva.salida.embarcacion} ({reserva.salida.empresa})
                    </strong>
                  </div>
                  <div>
                    <span className="journey-label">Fecha y hora de zarpe</span>
                    <strong className="journey-name">
                      {new Date(reserva.salida.fechaHora).toLocaleString('es-PE', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      })}
                    </strong>
                  </div>
                  <div>
                    <span className="journey-label">Total referencial en puerto</span>
                    <strong className="journey-name">
                      S/ {(Number(reserva.salida.precio) * Number(reserva.cantidad)).toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            <footer className="sheet-actions">
              {reserva.salida && onVerSalida && (
                <button
                  type="button"
                  className="apple-btn apple-btn--secondary"
                  onClick={() => onVerSalida(reserva.salida)}
                >
                  Ver ficha de la salida
                </button>
              )}
              <button
                type="button"
                className="apple-btn apple-btn--destructive"
                onClick={() => setConfirmarCancelacion(true)}
              >
                <IconTrash size={14} />
                <span>Cancelar reserva y liberar cupos</span>
              </button>
            </footer>
          </div>
        )}
      </div>

      {confirmarCancelacion && reserva && (
        <div className="sheet-backdrop" role="presentation">
          <div className="sheet-modal sheet-modal--narrow" role="dialog" aria-modal="true">
            <div className="sheet-headline">
              <span className="sheet-eyebrow sheet-eyebrow--danger">Confirmación requerida</span>
              <h2>¿Cancelar reserva {reserva.codigo}?</h2>
            </div>
            <p className="sheet-note">
              Al cancelar tu reserva, los <strong>{reserva.cantidad} cupo(s)</strong> volverán a estar disponibles inmediatamente para otros pasajeros.
            </p>
            <footer className="sheet-actions">
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={() => setConfirmarCancelacion(false)}
                disabled={cancelando}
              >
                Conservar reserva
              </button>
              <button
                type="button"
                className="apple-btn apple-btn--destructive"
                onClick={handleCancelar}
                disabled={cancelando}
              >
                {cancelando ? 'Cancelando...' : 'Sí, cancelar'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
