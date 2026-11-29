import { useEffect, useState } from 'react';
import { obtenerDestinos } from '../services/api';

const API = (import.meta.env.VITE_ML_URL || 'http://localhost:8000').replace(/\/$/, '');
const formato = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

const PUERTOS = ['Puerto Productores', 'Puerto Henry', 'Puerto Masusa', 'Puerto Bellavista Nanay'];

// Distancia aproximada por río desde Iquitos (km) y sentido de ida desde Iquitos.
const RUTAS = {
  'Nauta': [100, 'surcada'], 'Requena': [190, 'surcada'], 'Yurimaguas': [750, 'surcada'],
  'Pucallpa': [1000, 'surcada'], 'Contamana': [850, 'surcada'],
  'Mazán': [70, 'bajada'], 'Pebas': [290, 'bajada'],
  'Caballococha': [420, 'bajada'], 'Santa Rosa': [480, 'bajada']
};

const EMBARCACIONES = [['lancha', 'Lancha'], ['rapido', 'Rápido'], ['deslizador', 'Deslizador']];
const SENTIDOS = [['surcada', 'Surcada'], ['bajada', 'Bajada']];
const TEMPORADAS = [['creciente', 'Creciente'], ['vaciante', 'Vaciante']];
const ETIQUETA = Object.fromEntries([...EMBARCACIONES, ...SENTIDOS, ...TEMPORADAS]);

const INICIAL = {
  origen: PUERTOS[0], destino: '', tipo_embarcacion: 'rapido',
  sentido: 'surcada', temporada: 'creciente', distancia_km: ''
};

function mensajeError(datos) {
  if (typeof datos.detail === 'string') return datos.detail;
  return Object.entries(datos)
    .map(([campo, mensaje]) => `${campo.replaceAll('_', ' ')}: ${[].concat(mensaje).join(' ')}`)
    .join('. ');
}

// Al elegir origen/destino se autocompleta distancia y sentido (siguen siendo editables).
function autocompletar(f) {
  const origenEsPuerto = PUERTOS.includes(f.origen);
  const ruta = RUTAS[origenEsPuerto ? f.destino : f.origen];
  if (!ruta) return f;
  const [km, ida] = ruta;
  const sentido = origenEsPuerto ? ida : (ida === 'surcada' ? 'bajada' : 'surcada');
  return { ...f, distancia_km: String(km), sentido };
}

// El modelo se entrenó con rutas entre un puerto de Iquitos y una ciudad (ida o vuelta).
// Desde un puerto solo se ofrecen ciudades y desde una ciudad solo puertos.
function destinosPara(origen, ciudades) {
  return PUERTOS.includes(origen) ? ciudades : PUERTOS;
}

function Segmento({ name, valor, opciones, onChange }) {
  return (
    <div className="radio-segment" role="radiogroup">
      {opciones.map(([v, texto]) => (
        <label key={v} className={`radio-segment__pill ${valor === v ? 'is-selected' : ''}`}>
          <input type="radio" name={name} value={v} checked={valor === v} onChange={onChange} />
          {texto}
        </label>
      ))}
    </div>
  );
}

export default function EstimarTiempo() {
  const [form, setForm] = useState(INICIAL);
  const [destinos, setDestinos] = useState(Object.keys(RUTAS));
  const [resultado, setResultado] = useState(null);
  const [consulta, setConsulta] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    obtenerDestinos()
      .then((d) => setDestinos([...new Set([...Object.keys(RUTAS), ...d])].sort()))
      .catch(() => {}); // si Node no responde, se usa la lista local
  }, []);

  const cambiar = (e) => {
    const { name, value } = e.target;
    const nuevo = { ...form, [name]: value };
    if (name === 'origen' && !destinosPara(value, destinos.filter((d) => !PUERTOS.includes(d))).includes(nuevo.destino)) {
      nuevo.destino = '';
      nuevo.distancia_km = '';
    }
    setForm(name === 'origen' || name === 'destino' ? autocompletar(nuevo) : nuevo);
  };

  async function enviar(e) {
    e.preventDefault();
    setResultado(null); setError(''); setCargando(true);
    const datos = { ...form, distancia_km: Number(form.distancia_km) };
    try {
      const respuesta = await fetch(`${API}/api/predecir/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });
      const contenido = await respuesta.json().catch(() => null);
      if (!respuesta.ok || !contenido) {
        throw new Error(contenido ? mensajeError(contenido) : `Respuesta no disponible (HTTP ${respuesta.status}).`);
      }
      setConsulta(datos);
      setResultado(contenido);
    } catch (fallo) {
      setError(fallo instanceof TypeError ? 'No se pudo conectar con el servicio de estimación.' : fallo.message);
    } finally {
      setCargando(false);
    }
  }

  const ciudades = destinos.filter((d) => !PUERTOS.includes(d));
  const opciones = [...PUERTOS, ...ciudades];
  const esModelo = resultado && !resultado.metodo;

  return (
    <section className="estimar" aria-labelledby="titulo-estimar">
      <div className="hero-section">
        <h1 id="titulo-estimar" className="hero-title">Estima la duración de tu viaje.</h1>
        <p className="hero-subtitle">
          Un modelo de aprendizaje automático calcula las horas de navegación según la ruta, la embarcación y la temporada.
        </p>
      </div>

      <div className="estimar__layout">
        <form onSubmit={enviar} className="estimar__card">
          <fieldset disabled={cargando} className="estimar__fieldset">
            <div className="fields-row">
              <div className="field-item">
                <label htmlFor="est-origen" className="field-label">Origen</label>
                <select id="est-origen" name="origen" className="apple-input" value={form.origen} onChange={cambiar} required>
                  {opciones.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div className="field-item">
                <label htmlFor="est-destino" className="field-label">Destino</label>
                <select id="est-destino" name="destino" className="apple-input" value={form.destino} onChange={cambiar} required>
                  <option value="">Seleccione un destino…</option>
                  {destinosPara(form.origen, ciudades).filter((o) => o !== form.origen).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>

            <div className="field-item">
              <span className="field-label">Embarcación</span>
              <Segmento name="tipo_embarcacion" valor={form.tipo_embarcacion} opciones={EMBARCACIONES} onChange={cambiar} />
            </div>

            <div className="fields-row">
              <div className="field-item">
                <span className="field-label">Sentido de navegación</span>
                <Segmento name="sentido" valor={form.sentido} opciones={SENTIDOS} onChange={cambiar} />
              </div>
              <div className="field-item">
                <span className="field-label">Temporada del río</span>
                <Segmento name="temporada" valor={form.temporada} opciones={TEMPORADAS} onChange={cambiar} />
              </div>
            </div>

            <div className="field-item">
              <label htmlFor="est-distancia" className="field-label">Distancia por río (km)</label>
              <input id="est-distancia" name="distancia_km" type="number" min="1" max="3000" step="any"
                     className="apple-input" placeholder="Se completa al elegir la ruta"
                     value={form.distancia_km} onChange={cambiar} required />
            </div>

            <button className="apple-btn apple-btn--primary estimar__submit">
              {cargando ? 'Estimando…' : 'Estimar viaje'}
            </button>
          </fieldset>
        </form>

        <aside className="estimar__card estimar__result" role="status" aria-live="polite">
          {error && <div className="notice-banner notice-banner--error" role="alert">{error}</div>}

          {!resultado && !error && (
            <p className="estimar__empty">
              Elige el origen y el destino, ajusta los datos del viaje y pulsa <strong>Estimar viaje</strong>.
            </p>
          )}

          {resultado && (
            <>
              <span className={`estimar__badge ${esModelo ? '' : 'estimar__badge--warn'}`}>
                {esModelo ? 'Modelo de aprendizaje automático' : resultado.metodo === 'publicado' ? 'Tiempo publicado' : 'Estimación referencial'}
              </span>
              <div className="estimar__value">
                ≈ {formato.format(resultado.horas_estimadas)}<small>horas</small>
              </div>
              {esModelo && (
                <p className="estimar__margin">± {formato.format(resultado.mae_horas)} h de margen de error</p>
              )}
              {consulta && (
                <p className="estimar__route">
                  {consulta.origen} → {consulta.destino}
                  <span> · {formato.format(consulta.distancia_km)} km · {ETIQUETA[consulta.tipo_embarcacion]} · {ETIQUETA[consulta.sentido]} · {ETIQUETA[consulta.temporada]}</span>
                </p>
              )}
              {esModelo && (
                <p className="estimar__note">
                  Error absoluto medio en prueba de {formato.format(resultado.mae_horas)} h · Modelo v{resultado.version_modelo}
                </p>
              )}
              {resultado.metodo === 'publicado' && (
                <p className="estimar__note">
                  Tiempo publicado para esta ruta y embarcación, sin ajuste por distancia, temporada o sentido.{' '}
                  <a href={resultado.fuente_url}>{resultado.fuente}</a>
                </p>
              )}
              {resultado.metodo === 'referencial' && (
                <p className="estimar__note">
                  Calculada con una velocidad supuesta de {formato.format(resultado.velocidad_referencia_kmh)} km/h,
                  porque el modelo de aprendizaje automático no está disponible en este momento.
                </p>
              )}
            </>
          )}
        </aside>
      </div>
    </section>
  );
}
