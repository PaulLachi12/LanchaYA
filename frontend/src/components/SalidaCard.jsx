import React from 'react';
import { IconAnchor, IconArrowRight, IconCalendar, IconClock, IconEdit, IconTrash } from './Icons';

const TIPO_FORMATO = {
  lancha: { nombre: 'Lancha', tag: 'Motonave' },
  rapido: { nombre: 'Rápido', tag: 'Desembarque rápido' },
  deslizador: { nombre: 'Deslizador', tag: 'Expreso' }
};

function formatFecha(isoString) {
  if (!isoString) return { fecha: '—', hora: '—' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { fecha: isoString, hora: '' };

  const fecha = d.toLocaleDateString('es-PE', {
    weekday: 'short',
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

function getCuposTone(cupos) {
  const n = Number(cupos) || 0;
  if (n > 20) {
    return {
      dotClass: 'dot-positive',
      label: `${n} cupos`,
      sub: 'Disponibilidad alta'
    };
  }
  if (n >= 8) {
    return {
      dotClass: 'dot-medium',
      label: `${n} cupos`,
      sub: 'Pocos cupos'
    };
  }
  return {
    dotClass: 'dot-low',
    label: n > 0 ? `${n} cupos restantes` : 'Agotado',
    sub: 'Últimas plazas'
  };
}

export default function SalidaCard({ salida, onEditar, onEliminar }) {
  const tipoInfo = TIPO_FORMATO[salida.tipo] || { nombre: salida.tipo, tag: 'Servicio fluvial' };
  const { fecha, hora } = formatFecha(salida.fechaHora);
  const cuposInfo = getCuposTone(salida.cupos);

  return (
    <article className="boat-card" tabIndex={0}>
      {/* Cabecera: Tipo y Precio */}
      <header className="boat-card__top">
        <div className="boat-card__meta">
          <span className="boat-badge">{tipoInfo.nombre}</span>
          <span className="boat-card__embarcacion">{salida.embarcacion || 'Embarcación fluvial'}</span>
        </div>
        <div className="boat-price">
          <span className="boat-price__currency">S/</span>
          <span className="boat-price__value">{Number(salida.precio).toFixed(2)}</span>
        </div>
      </header>

      {/* Trayecto: Origen a Destino */}
      <div className="boat-journey">
        <div className="journey-stop journey-stop--origin">
          <span className="journey-label">Salida de Iquitos</span>
          <strong className="journey-name">{salida.puerto}</strong>
        </div>
        
        <div className="journey-connector" aria-hidden="true">
          <div className="journey-line"></div>
          <IconArrowRight size={14} className="journey-arrow" />
        </div>

        <div className="journey-stop journey-stop--dest">
          <span className="journey-label">Destino</span>
          <strong className="journey-name">{salida.destino}</strong>
        </div>
      </div>

      {/* Datos clave de navegación */}
      <dl className="boat-specs">
        <div className="boat-spec">
          <dt className="spec-label">
            <IconCalendar size={13} /> Fecha
          </dt>
          <dd className="spec-val">{fecha}</dd>
        </div>

        <div className="boat-spec">
          <dt className="spec-label">
            <IconClock size={13} /> Hora
          </dt>
          <dd className="spec-val">{hora}</dd>
        </div>

        <div className="boat-spec">
          <dt className="spec-label">Travesía</dt>
          <dd className="spec-val">{salida.duracionHoras ? `${salida.duracionHoras} h est.` : '—'}</dd>
        </div>
      </dl>

      {/* Operador de la lancha */}
      <div className="boat-operator">
        <span className="operator-label">Operador registrado</span>
        <span className="operator-name">{salida.empresa}</span>
      </div>

      {/* Footer de la tarjeta con disponibilidad y acciones */}
      <footer className="boat-card__footer">
        <div className="capacity-pill" title={cuposInfo.sub}>
          <span className={`status-indicator ${cuposInfo.dotClass}`} />
          <span className="capacity-text">{cuposInfo.label}</span>
        </div>

        <div className="card-actions">
          <button
            type="button"
            className="action-btn action-btn--subtle"
            onClick={() => onEditar(salida)}
            aria-label={`Editar salida hacia ${salida.destino}`}
          >
            <IconEdit size={13} />
            <span>Editar</span>
          </button>
          <button
            type="button"
            className="action-btn action-btn--destructive"
            onClick={() => onEliminar(salida)}
            aria-label={`Eliminar salida de ${salida.empresa}`}
          >
            <IconTrash size={13} />
            <span>Eliminar</span>
          </button>
        </div>
      </footer>
    </article>
  );
}
