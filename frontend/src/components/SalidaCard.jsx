import React from 'react';

const ETIQUETAS_TIPO = {
  lancha: { texto: 'Lancha', icono: '🚢', clase: 'badge-lancha' },
  rapido: { texto: 'Rápido', icono: '🚤', clase: 'badge-rapido' },
  deslizador: { texto: 'Deslizador', icono: '⚡', clase: 'badge-deslizador' }
};

function formatearFechaHora(isoString) {
  if (!isoString) return { fecha: '—', hora: '—' };
  const fechaObj = new Date(isoString);
  if (Number.isNaN(fechaObj.getTime())) {
    return { fecha: isoString, hora: '' };
  }

  const fecha = fechaObj.toLocaleDateString('es-PE', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });

  const hora = fechaObj.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  return { fecha, hora };
}

function obtenerEstadoCupos(cupos) {
  const num = Number(cupos) || 0;
  if (num > 20) {
    return {
      clase: 'cupos-verde',
      etiqueta: `${num} cupos disponibles`,
      estado: 'Alta disponibilidad'
    };
  }
  if (num >= 8) {
    return {
      clase: 'cupos-amarillo',
      etiqueta: `${num} cupos disponibles`,
      estado: 'Pocos cupos'
    };
  }
  return {
    clase: 'cupos-rojo',
    etiqueta: num > 0 ? `¡Últimos ${num} cupos!` : 'Sin cupos',
    estado: 'Crítico'
  };
}

export default function SalidaCard({ salida, onEditar, onEliminar }) {
  const infoTipo = ETIQUETAS_TIPO[salida.tipo] || {
    texto: salida.tipo,
    icono: '⛴️',
    clase: 'badge-lancha'
  };
  const { fecha, hora } = formatearFechaHora(salida.fechaHora);
  const infoCupos = obtenerEstadoCupos(salida.cupos);

  return (
    <article className="salida-card">
      <div className="salida-card__header">
        <span className={`tipo-badge ${infoTipo.clase}`}>
          <span aria-hidden="true">{infoTipo.icono}</span> {infoTipo.texto}
        </span>
        <div className="salida-card__precio">
          <span className="moneda">S/</span>
          <span className="monto">{Number(salida.precio).toFixed(2)}</span>
        </div>
      </div>

      <div className="salida-card__ruta">
        <div className="ruta-origen">
          <span className="ruta-label">ORIGEN (IQUITOS)</span>
          <strong className="ruta-puerto">⚓ {salida.puerto}</strong>
        </div>
        <div className="ruta-flecha" aria-hidden="true">
          <span>→</span>
        </div>
        <div className="ruta-destino">
          <span className="ruta-label">DESTINO</span>
          <strong className="ruta-ciudad">📍 {salida.destino}</strong>
        </div>
      </div>

      <div className="salida-card__empresa">
        <div>
          <span className="detalle-label">Empresa</span>
          <p className="empresa-nombre">{salida.empresa}</p>
        </div>
        <div>
          <span className="detalle-label">Embarcación</span>
          <p className="embarcacion-nombre">🛳️ {salida.embarcacion || 'No especificada'}</p>
        </div>
      </div>

      <div className="salida-card__horario">
        <div className="horario-item">
          <span className="horario-icono" aria-hidden="true">📅</span>
          <div>
            <span className="detalle-label">Fecha de salida</span>
            <strong>{fecha}</strong>
          </div>
        </div>
        <div className="horario-item">
          <span className="horario-icono" aria-hidden="true">⏰</span>
          <div>
            <span className="detalle-label">Hora</span>
            <strong>{hora}</strong>
          </div>
        </div>
        <div className="horario-item">
          <span className="horario-icono" aria-hidden="true">⏳</span>
          <div>
            <span className="detalle-label">Duración est.</span>
            <strong>{salida.duracionHoras || '—'} h</strong>
          </div>
        </div>
      </div>

      <div className="salida-card__footer">
        <div className={`cupos-indicador ${infoCupos.clase}`} title={infoCupos.estado}>
          <span className="cupos-dot" />
          <span>{infoCupos.etiqueta}</span>
        </div>

        <div className="salida-card__acciones">
          <button
            type="button"
            className="btn-accion btn-editar"
            onClick={() => onEditar(salida)}
            title="Editar esta salida"
          >
            ✏️ Editar
          </button>
          <button
            type="button"
            className="btn-accion btn-eliminar"
            onClick={() => onEliminar(salida)}
            title="Eliminar esta salida"
          >
            🗑️ Eliminar
          </button>
        </div>
      </div>
    </article>
  );
}

