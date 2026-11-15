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
    Boolean(filtros.q) ||
    Boolean(filtros.precioMin) ||
    Boolean(filtros.precioMax) ||
    Boolean(filtros.rango) ||
    Boolean(filtros.empresaId) ||
    filtros.orden !== 'fecha' ||
    filtros.dir !== 'asc';

  const handleSortChange = (e) => {
    const [orden, dir] = e.target.value.split(':');
    onChangeFiltro('orden', orden);
    onChangeFiltro('dir', dir);
  };

  const sortValue = `${filtros.orden || 'fecha'}:${filtros.dir || 'asc'}`;

  return (
    <nav className="filter-shelf" aria-label="Filtros de itinerario fluvial">
      <div className="filter-shelf__bar">
        {/* Búsqueda por texto (?q=) */}
        <div className="filter-searchbox">
          <IconSearch size={16} className="filter-searchbox__icon" />
          <input
            type="search"
            name="q"
            placeholder="Buscar empresa, embarcación o puerto..."
            value={filtros.q || ''}
            onChange={(e) => onChangeFiltro('q', e.target.value)}
            className="filter-searchbox__input"
            aria-label="Buscar salidas por texto"
          />
          {filtros.q && (
            <button
              type="button"
              className="filter-searchbox__clear"
              onClick={() => onChangeFiltro('q', '')}
              aria-label="Borrar búsqueda"
            >
              <IconClose size={14} />
            </button>
          )}
        </div>

        {/* Segmented controls para tipo de embarcación */}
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

      {/* Fila principal de selectores: Destino, Fecha, Rango de Precio y Orden */}
      <div className="filter-shelf__grid">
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
            onChange={(e) => {
              onChangeFiltro('rango', '');
              onChangeFiltro('fecha', e.target.value);
            }}
            className="apple-date-input"
          />
        </div>

        <div className="filter-select-wrapper">
          <label className="filter-label">Rango de tarifa (S/)</label>
          <div className="price-range-inputs">
            <input
              type="number"
              min="0"
              placeholder="Mín"
              value={filtros.precioMin || ''}
              onChange={(e) => onChangeFiltro('precioMin', e.target.value)}
              className="apple-date-input price-mini-input"
              aria-label="Precio mínimo"
            />
            <span className="price-sep">–</span>
            <input
              type="number"
              min="0"
              placeholder="Máx"
              value={filtros.precioMax || ''}
              onChange={(e) => onChangeFiltro('precioMax', e.target.value)}
              className="apple-date-input price-mini-input"
              aria-label="Precio máximo"
            />
          </div>
        </div>

        <div className="filter-select-wrapper">
          <label htmlFor="filtro-orden" className="filter-label">Ordenar por</label>
          <select
            id="filtro-orden"
            value={sortValue}
            onChange={handleSortChange}
            className="apple-select"
          >
            <option value="fecha:asc">Fecha: más próxima</option>
            <option value="fecha:desc">Fecha: más lejana</option>
            <option value="precio:asc">Precio: menor a mayor</option>
            <option value="precio:desc">Precio: mayor a menor</option>
            <option value="duracion:asc">Duración: más rápida</option>
            <option value="duracion:desc">Duración: más larga</option>
          </select>
        </div>
      </div>

      {/* Fila inferior: Atajos de tiempo ("Solo salidas de hoy" y "Próximas 48 horas") + contador y limpiar */}
      <div className="filter-shelf__bottom">
        <div className="quick-pills">
          <button
            type="button"
            className={`quick-pill ${filtros.rango === '' ? 'is-active' : ''}`}
            onClick={() => onChangeFiltro('rango', '')}
          >
            Todas las fechas
          </button>
          <button
            type="button"
            className={`quick-pill ${filtros.rango === 'hoy' ? 'is-active' : ''}`}
            onClick={() => {
              onChangeFiltro('fecha', '');
              onChangeFiltro('rango', filtros.rango === 'hoy' ? '' : 'hoy');
            }}
          >
            Solo salidas de hoy
          </button>
          <button
            type="button"
            className={`quick-pill ${filtros.rango === '48h' ? 'is-active' : ''}`}
            onClick={() => {
              onChangeFiltro('fecha', '');
              onChangeFiltro('rango', filtros.rango === '48h' ? '' : '48h');
            }}
          >
            Próximas 48 horas
          </button>
        </div>

        <div className="filter-summary">
          <span className="summary-count">
            <strong>{totalResultados}</strong> {totalResultados === 1 ? 'salida encontrada' : 'salidas encontradas'}
          </span>
          {tieneFiltros && (
            <button
              type="button"
              className="text-link-action"
              onClick={onLimpiarFiltros}
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}
