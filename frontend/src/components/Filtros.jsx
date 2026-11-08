import React from 'react';
import { IconSearch, IconClose } from './Icons';

export default function Filtros({
  filtros,
  destinos,
  onChangeFiltro,
  onLimpiarFiltros,
  totalResultados
}) {
  const tieneFiltros =
    Boolean(filtros.destino) ||
    Boolean(filtros.fecha) ||
    Boolean(filtros.tipo) ||
    Boolean(filtros.busqueda);

  return (
    <nav className="filter-shelf" aria-label="Filtros de itinerario fluvial">
      <div className="filter-shelf__bar">
        {/* Búsqueda por texto integrada estilo Apple spotlight */}
        <div className="filter-searchbox">
          <IconSearch size={16} className="filter-searchbox__icon" />
          <input
            type="search"
            name="busqueda"
            placeholder="Buscar por empresa o embarcación..."
            value={filtros.busqueda}
            onChange={(e) => onChangeFiltro('busqueda', e.target.value)}
            className="filter-searchbox__input"
            aria-label="Buscar salidas por nombre"
          />
          {filtros.busqueda && (
            <button
              type="button"
              className="filter-searchbox__clear"
              onClick={() => onChangeFiltro('busqueda', '')}
              aria-label="Borrar búsqueda"
            >
              <IconClose size={14} />
            </button>
          )}
        </div>

        {/* Segmented controls para tipo de transporte */}
        <div className="segmented-group" role="radiogroup" aria-label="Filtrar por tipo">
          <button
            type="button"
            className={`segmented-item ${filtros.tipo === '' ? 'is-active' : ''}`}
            onClick={() => onChangeFiltro('tipo', '')}
          >
            Todos
          </button>
          <button
            type="button"
            className={`segmented-item ${filtros.tipo === 'rapido' ? 'is-active' : ''}`}
            onClick={() => onChangeFiltro('tipo', 'rapido')}
          >
            Rápidos
          </button>
          <button
            type="button"
            className={`segmented-item ${filtros.tipo === 'lancha' ? 'is-active' : ''}`}
            onClick={() => onChangeFiltro('tipo', 'lancha')}
          >
            Lanchas
          </button>
          <button
            type="button"
            className={`segmented-item ${filtros.tipo === 'deslizador' ? 'is-active' : ''}`}
            onClick={() => onChangeFiltro('tipo', 'deslizador')}
          >
            Deslizadores
          </button>
        </div>
      </div>

      {/* Selects secundarios: destino y fecha */}
      <div className="filter-shelf__selectors">
        <div className="filter-select-wrapper">
          <label htmlFor="filtro-destino" className="filter-label">Destino fluvial</label>
          <select
            id="filtro-destino"
            name="destino"
            value={filtros.destino}
            onChange={(e) => onChangeFiltro('destino', e.target.value)}
            className="apple-select"
          >
            <option value="">Cualquier destino ({destinos.length})</option>
            {destinos.map((dest) => (
              <option key={dest} value={dest}>
                {dest}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-select-wrapper">
          <label htmlFor="filtro-fecha" className="filter-label">Fecha de partida</label>
          <input
            id="filtro-fecha"
            type="date"
            name="fecha"
            value={filtros.fecha}
            onChange={(e) => onChangeFiltro('fecha', e.target.value)}
            className="apple-date-input"
          />
        </div>

        <div className="filter-summary">
          <span className="summary-count">
            <strong>{totalResultados}</strong> {totalResultados === 1 ? 'salida disponible' : 'salidas disponibles'}
          </span>
          {tieneFiltros && (
            <button
              type="button"
              className="text-link-action"
              onClick={onLimpiarFiltros}
            >
              Restablecer
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
