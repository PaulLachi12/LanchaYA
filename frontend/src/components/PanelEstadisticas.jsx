import React, { useState, useEffect } from 'react';
import { obtenerEstadisticas } from '../services/api';
import { IconChart, IconShip, IconTicket } from './Icons';

export default function PanelEstadisticas() {
  const [stats, setStats] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = async () => {
    setCargando(true);
    setError('');
    try {
      const data = await obtenerEstadisticas();
      setStats(data);
    } catch (err) {
      setError('No se pudieron cargar las estadísticas del servidor.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  if (cargando) {
    return (
      <div className="apple-status-box">
        <div className="apple-spinner" />
        <p className="status-text">Calculando métricas fluviales...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="apple-status-box apple-status-box--error">
        <h2 className="status-title">Error al cargar el panel</h2>
        <p className="status-desc">{error}</p>
        <button type="button" className="apple-btn apple-btn--secondary" onClick={cargar}>
          Reintentar
        </button>
      </div>
    );
  }

  const maxSalidasDestino = Math.max(
    1,
    ...(stats.porDestino || []).map((d) => d.totalSalidas)
  );
  const maxPrecioDestino = Math.max(
    1,
    ...(stats.porDestino || []).map((d) => d.precioPromedio)
  );

  const tiposEntries = Object.entries(stats.salidasPorTipo || {});
  const maxTipo = Math.max(1, ...tiposEntries.map(([, val]) => val));

  return (
    <div className="panel-dashboard">
      <header className="section-header-bar">
        <div>
          <span className="sheet-eyebrow">Analítica en tiempo real · GET /api/estadisticas</span>
          <h2 className="status-title">Panel de Estadísticas Fluviales</h2>
        </div>
        <button type="button" className="apple-btn apple-btn--secondary apple-btn--sm" onClick={cargar}>
          Actualizar métricas
        </button>
      </header>

      {/* Tarjetas de totales */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-label">Total de salidas</span>
            <IconShip size={18} />
          </div>
          <strong className="kpi-value">{stats.totalSalidas}</strong>
          <span className="kpi-sub">Programadas en la cuenca</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-label">Cupos reservados</span>
            <IconTicket size={18} />
          </div>
          <strong className="kpi-value">{stats.cuposReservados}</strong>
          <span className="kpi-sub">
            {stats.totalReservas} {stats.totalReservas === 1 ? 'reserva activa' : 'reservas activas'}
          </span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-label">Cupos disponibles</span>
            <IconChart size={18} />
          </div>
          <strong className="kpi-value">{stats.cuposDisponiblesTotales}</strong>
          <span className="kpi-sub">De {stats.capacidadTotal} plazas totales</span>
        </div>

        <div className="kpi-card">
          <div className="kpi-card__top">
            <span className="kpi-label">Tarifa promedio</span>
            <span className="kpi-currency">S/</span>
          </div>
          <strong className="kpi-value">S/ {Number(stats.precioGeneralPromedio).toFixed(2)}</strong>
          <span className="kpi-sub">Promedio general de rutas</span>
        </div>
      </div>

      {/* Gráficos de barras interactivos */}
      <div className="charts-grid">
        {/* Gráfico 1: Salidas por destino */}
        <section className="chart-card">
          <h3 className="chart-title">Total de salidas por destino</h3>
          <p className="chart-subtitle">Frecuencia de zarpes desde puertos de Iquitos</p>

          <div className="bar-chart-list">
            {(stats.porDestino || []).map((item) => {
              const widthPct = Math.round((item.totalSalidas / maxSalidasDestino) * 100);
              return (
                <div key={item.destino} className="bar-chart-row">
                  <div className="bar-chart-label">
                    <strong>{item.destino}</strong>
                    <span>{item.totalSalidas} {item.totalSalidas === 1 ? 'salida' : 'salidas'}</span>
                  </div>
                  <div className="bar-chart-track">
                    <div
                      className="bar-chart-fill bar-chart-fill--accent"
                      style={{ width: `${Math.max(8, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gráfico 2: Precio promedio por destino */}
        <section className="chart-card">
          <h3 className="chart-title">Precio promedio por destino (S/)</h3>
          <p className="chart-subtitle">Tarifa media referencial según ruta fluvial</p>

          <div className="bar-chart-list">
            {(stats.porDestino || []).map((item) => {
              const widthPct = Math.round((item.precioPromedio / maxPrecioDestino) * 100);
              return (
                <div key={item.destino} className="bar-chart-row">
                  <div className="bar-chart-label">
                    <strong>{item.destino}</strong>
                    <span>S/ {Number(item.precioPromedio).toFixed(2)}</span>
                  </div>
                  <div className="bar-chart-track">
                    <div
                      className="bar-chart-fill bar-chart-fill--emerald"
                      style={{ width: `${Math.max(8, widthPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gráfico 3: Salidas por tipo de embarcación */}
        <section className="chart-card">
          <h3 className="chart-title">Distribución por tipo de embarcación</h3>
          <p className="chart-subtitle">Rápidos, lanchas (motonaves) y deslizadores</p>

          <div className="vertical-bars-wrap">
            {tiposEntries.map(([tipo, cantidad]) => {
              const heightPct = Math.round((cantidad / maxTipo) * 100);
              const label =
                tipo === 'rapido' ? 'Rápidos' : tipo === 'lancha' ? 'Lanchas' : 'Deslizadores';
              return (
                <div key={tipo} className="v-bar-col">
                  <span className="v-bar-value">{cantidad}</span>
                  <div className="v-bar-track">
                    <div
                      className="v-bar-fill"
                      style={{ height: `${Math.max(12, heightPct)}%` }}
                    />
                  </div>
                  <span className="v-bar-label">{label}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Gráfico 4: Estado operativo de las salidas */}
        <section className="chart-card">
          <h3 className="chart-title">Salidas según estado operativo</h3>
          <p className="chart-subtitle">Monitoreo en tiempo real de puertos</p>

          <div className="estado-stats-grid">
            {Object.entries(stats.salidasPorEstado || {}).map(([est, count]) => (
              <div key={est} className="estado-stat-item">
                <span className={`estado-badge estado-badge--${est === 'zarpó' ? 'zarpo' : est}`}>
                  {est.charAt(0).toUpperCase() + est.slice(1)}
                </span>
                <strong className="estado-stat-count">{count}</strong>
                <span className="journey-label">embarcaciones</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
