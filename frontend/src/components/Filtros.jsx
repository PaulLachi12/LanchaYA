import React from 'react';

export default function Filtros({
  filtros,
  destinos,
  onChangeFiltro,
  onLimpiarFiltros,
  totalResultados
}) {
  const hayFiltrosActivos =
    Boolean(filtros.destino) ||
    Boolean(filtros.fecha) ||
    Boolean(filtros.tipo) ||
    Boolean(filtros.busqueda);

  return (
    <section className="filtros-panel" aria-label="Filtros de búsqueda de salidas">
      <div className="filtros-header">
        <div>
          <h2 className="filtros-titulo">🔍 Buscar y filtrar salidas</h2>
          <p className="filtros-subtitulo">
            Filtra por destino, fecha, tipo de embarcación o nombre de empresa
          </p>
        </div>
        <span className="resultados-contador">
          {totalResultados} {totalResultados === 1 ? 'salida encontrada' : 'salidas encontradas'}
        </span>
      </div>

      <div className="filtros-grid">
        <div className="filtro-campo">
          <label htmlFor="filtro-destino">Destino</label>
          <select
            id="filtro-destino"
            name="destino"
            value={filtros.destino}
            onChange={(e) => onChangeFiltro('destino', e.target.value)}
          >
            <option value="">Todos los destinos</option>
            {destinos.map((dest) => (
              <option key={dest} value={dest}>
                {dest}
              </option>
            ))}
          </select>
        </div>

        <div className="filtro-campo">
          <label htmlFor="filtro-fecha">Fecha de viaje</label>
          <input
            id="filtro-fecha"
            type="date"
            name="fecha"
            value={filtros.fecha}
            onChange={(e) => onChangeFiltro('fecha', e.target.value)}
          />
        </div>

        <div className="filtro-campo">
          <label htmlFor="filtro-tipo">Tipo de embarcación</label>
          <select
            id="filtro-tipo"
            name="tipo"
            value={filtros.tipo}
            onChange={(e) => onChangeFiltro('tipo', e.target.value)}
          >
            <option value="">Todos los tipos</option>
            <option value="rapido">🚤 Rápido</option>
            <option value="lancha">🚢 Lancha</option>
            <option value="deslizador">⚡ Deslizador</option>
          </select>
        </div>

        <div className="filtro-campo">
          <label htmlFor="filtro-busqueda">Empresa o embarcación</label>
          <input
            id="filtro-busqueda"
            type="search"
            name="busqueda"
            placeholder="Ej. Río Itaya, Eduardo VII..."
            value={filtros.busqueda}
            onChange={(e) => onChangeFiltro('busqueda', e.target.value)}
          />
        </div>
      </div>

      {hayFiltrosActivos && (
        <div className="filtros-acciones">
          <div className="chips-activos">
            {filtros.destino && <span className="chip-filtro">Destino: {filtros.destino}</span>}
            {filtros.fecha && <span className="chip-filtro">Fecha: {filtros.fecha}</span>}
            {filtros.tipo && <span className="chip-filtro">Tipo: {filtros.tipo}</span>}
            {filtros.busqueda && <span className="chip-filtro">Búsqueda: "{filtros.busqueda}"</span>}
          </div>
          <button
            type="button"
            className="btn-limpiar"
            onClick={onLimpiarFiltros}
          >
            ✕ Limpiar filtros
          </button>
        </div>
      )}
    </section>
  );
}

