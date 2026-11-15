import React from 'react';
import {
  IconArrowRight,
  IconEdit,
  IconTrash
} from './Icons';

const TIPO_FORMATO = {
  lancha: 'Lancha',
  rapido: 'Rápido',
  deslizador: 'Deslizador'
};

const ESTADO_META = {
  programada: { label: 'Programada', className: 'estado-badge--programada' },
  abordando: { label: 'Abordando', className: 'estado-badge--abordando' },
  zarpó: { label: 'Zarpó', className: 'estado-badge--zarpo' },
  cancelada: { label: 'Cancelada', className: 'estado-badge--cancelada' }
};

function formatFecha(isoString) {
  if (!isoString) return { fecha: '—', hora: '—' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { fecha: isoString, hora: '' };

  const fecha = d.toLocaleDateString('es-PE', {
    day: 'numeric',
    month: 'short'
  });

  const hora = d.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  return { fecha, hora };
}

function getCuposInfo(cupos, cuposTotales) {
  const disp = Math.max(0, Number(cupos) || 0);
  const tot = Math.max(Number(cuposTotales) || disp || 30, disp, 1);
  const pctDisponible = Math.round((disp / tot) * 100);

  if (pctDisponible > 50) {
    return {
      dotClass: 'dot-positive',
      barClass: 'bar-fill--positive',
      label: `${disp} de ${tot} disponibles`,
      pctDisponible
    };
  }
  if (pctDisponible >= 20) {
    return {
      dotClass: 'dot-medium',
      barClass: 'bar-fill--warning',
      label: `${disp} de ${tot} disponibles`,
      pctDisponible
    };
  }
  return {
    dotClass: 'dot-low',
    barClass: 'bar-fill--danger',
    label: disp > 0 ? `Últimos ${disp} cupos` : 'Agotado',
    pctDisponible
  };
}

export default function SalidaCard({
  salida,
  onVerDetalle,
  onCambiarEstado,
  onEditar,
  onEliminar
}) {
  const tipoLabel = TIPO_FORMATO[salida.tipo] || salida.tipo;
  const { fecha, hora } = formatFecha(salida.fechaHora);
  const estadoActual = (salida.estado || 'programada').toLowerCase();
  const estadoInfo = ESTADO_META[estadoActual] || ESTADO_META.programada;
  const cuposInfo = getCuposInfo(salida.cupos, salida.cuposTotales);
  const bloqueadaReserva =
    estadoActual === 'zarpó' || estadoActual === 'cancelada' || Number(salida.cupos) <= 0;

  return (
    <article className="boat-card">
      <header className="boat-card__top">
        <div className="boat-card__meta">
          <div className="boat-badges-row">
            <span className="boat-badge">{tipoLabel}</span>
            <span className={`estado-badge ${estadoInfo.className}`}>
              {estadoInfo.label}
            </span>
          </div>
          <h3
            className="boat-card__embarcacion boat-card__embarcacion--clickable"
            onClick={() => onVerDetalle(salida)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onVerDetalle(salida)}
          >
            {salida.embarcacion || 'Embarcación fluvial'}
          </h3>
          <span className="boat-card__empresa">{salida.empresa}</span>
        </div>

        <div className="boat-price">
          <span className="boat-price__currency">S/</span>
          <span className="boat-price__value">{Number(salida.precio).toFixed(0)}</span>
        </div>
      </header>

      <div
        className="boat-journey boat-journey--clickable"
        onClick={() => onVerDetalle(salida)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onVerDetalle(salida)}
      >
        <div className="journey-stop journey-stop--origin">
          <span className="journey-label">Origen</span>
          <strong className="journey-name">{salida.puerto}</strong>
        </div>

        <div className="journey-connector" aria-hidden="true">
          <IconArrowRight size={14} className="journey-arrow" />
        </div>

        <div className="journey-stop journey-stop--dest">
          <span className="journey-label">Destino</span>
          <strong className="journey-name">{salida.destino}</strong>
        </div>
      </div>

      <dl className="boat-specs">
        <div className="boat-spec">
          <dt className="spec-label">Fecha</dt>
          <dd className="spec-val">{fecha}</dd>
        </div>

        <div className="boat-spec">
          <dt className="spec-label">Salida</dt>
          <dd className="spec-val">{hora}</dd>
        </div>

        <div className="boat-spec">
          <dt className="spec-label">Duración</dt>
          <dd className="spec-val">
            {salida.duracionHoras ? `${salida.duracionHoras} h` : '—'}
          </dd>
        </div>
      </dl>

      <div className="capacity-bar-block">
        <div className="capacity-bar-header">
          <span className="capacity-pill">
            <span className={`status-indicator ${cuposInfo.dotClass}`} />
            <span className="capacity-text">{cuposInfo.label}</span>
          </span>
          <span className="capacity-pct">{cuposInfo.pctDisponible}%</span>
        </div>
        <div className="capacity-track" aria-hidden="true">
          <div
            className={`capacity-fill ${cuposInfo.barClass}`}
            style={{ width: `${Math.max(4, cuposInfo.pctDisponible)}%` }}
          />
        </div>
      </div>

      <footer className="boat-card__footer">
        <button
          type="button"
          className={`action-btn ${bloqueadaReserva ? 'action-btn--subtle' : 'action-btn--primary-soft'}`}
          onClick={() => onVerDetalle(salida)}
        >
          <span>{bloqueadaReserva ? 'Ver detalles' : 'Reservar'}</span>
        </button>

        <div className="card-actions">
          <select
            aria-label="Cambiar estado"
            value={estadoActual}
            onChange={(e) => onCambiarEstado && onCambiarEstado(salida.id, e.target.value)}
            className="estado-mini-select"
          >
            <option value="programada">Programada</option>
            <option value="abordando">Abordando</option>
            <option value="zarpó">Zarpó</option>
            <option value="cancelada">Cancelada</option>
          </select>

          <button
            type="button"
            className="action-btn action-btn--subtle"
            onClick={() => onEditar(salida)}
            aria-label={`Editar salida hacia ${salida.destino}`}
            title="Editar"
          >
            <IconEdit size={13} />
          </button>
          <button
            type="button"
            className="action-btn action-btn--destructive"
            onClick={() => onEliminar(salida)}
            aria-label={`Eliminar salida de ${salida.empresa}`}
            title="Eliminar"
          >
            <IconTrash size={13} />
          </button>
        </div>
      </footer>
    </article>
  );
}
