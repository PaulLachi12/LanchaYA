import { useEffect, useRef, useState } from 'react';

// Modelo exportado de Teachable Machine (TensorFlow.js): model.json, metadata.json y weights.bin.
const RUTA = '/modelo-embarcaciones/';
const API = (import.meta.env.VITE_ML_URL || 'http://localhost:8000').replace(/\/$/, '');
const NOMBRES = { lancha: 'Lancha', rapido: 'Rápido', ferry: 'Ferry', otro: 'Otro' };
const porcentaje = (c) => Math.round(c * 100);

export default function ClasificarFoto() {
  const [tf, setTf] = useState(null);
  const [modelo, setModelo] = useState(null);
  const [etiquetas, setEtiquetas] = useState([]);
  const [foto, setFoto] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [error, aviso] = useState('');
  const [clasificando, setClasificando] = useState(false);
  const img = useRef(null);

  const cargarHistorial = () =>
    fetch(`${API}/api/clasificaciones/`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => setHistorial(d.slice(0, 5)))
      .catch(() => aviso('No se pudo leer el historial: ¿está corriendo Django en ' + API + '?'));

  useEffect(() => {
    let activo = true;
    (async () => {
      try {
        const lib = await import('@tensorflow/tfjs'); // se descarga solo al abrir esta página
        const [m, meta] = await Promise.all([
          lib.loadLayersModel(RUTA + 'model.json'),
          fetch(RUTA + 'metadata.json').then((r) => {
            if (!r.ok) throw new Error('metadata.json no encontrado');
            return r.json();
          })
        ]);
        if (!activo) return;
        setTf(lib); setModelo(m); setEtiquetas(meta.labels);
      } catch (e) {
        if (activo) aviso(`No se pudo cargar el modelo (${e.message}). Copia el zip de TensorFlow.js a frontend/public/modelo-embarcaciones/.`);
      }
    })();
    cargarHistorial();
    return () => { activo = false; };
  }, []);

  useEffect(() => () => foto && URL.revokeObjectURL(foto), [foto]);

  async function clasificar() {
    setClasificando(true); aviso('');
    try {
      // Todo ocurre en el navegador: la foto nunca se envía a ningún servidor.
      const salida = tf.tidy(() => {
        const t = tf.browser.fromPixels(img.current);
        const [h, w] = t.shape;
        const s = Math.min(h, w); // recorte cuadrado al centro, como Teachable Machine
        const cuadro = t.slice([Math.floor((h - s) / 2), Math.floor((w - s) / 2), 0], [s, s, 3]);
        const x = tf.image.resizeBilinear(cuadro, [224, 224]).toFloat().div(127.5).sub(1).expandDims(0);
        return modelo.predict(x);
      });
      const probs = Array.from(await salida.data());
      salida.dispose();
      const i = probs.indexOf(Math.max(...probs));
      const nuevo = { tipo: etiquetas[i], confianza: probs[i], origen: 'web' };
      setResultado(nuevo);

      // A Django solo viaja la clase y la confianza.
      const r = await fetch(`${API}/api/clasificaciones/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevo)
      });
      if (!r.ok) throw new Error(`Django respondió ${r.status}: ${await r.text()}`);
      await cargarHistorial();
    } catch (e) {
      aviso('No se pudo clasificar o guardar: ' + e.message);
    } finally {
      setClasificando(false);
    }
  }

  const elegir = (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    setResultado(null);
    setFoto(URL.createObjectURL(archivo));
    e.target.value = ''; // permite volver a elegir la misma foto
  };

  const listo = Boolean(modelo) && etiquetas.length > 0;

  return (
    <section className="estimar" aria-labelledby="titulo-clasificar">
      <div className="hero-section">
        <h1 id="titulo-clasificar" className="hero-title">Reconoce tu embarcación.</h1>
        <p className="hero-subtitle">
          Sube una foto y el modelo la clasifica en tu propio dispositivo. La foto no sale de tu navegador:
          solo se guarda la clase y la confianza.
        </p>
      </div>

      <div className="estimar__layout">
        <div className="estimar__card">
          <label htmlFor="foto-embarcacion" className="field-label">Foto de la embarcación</label>
          <input
            id="foto-embarcacion"
            type="file"
            accept="image/*"
            className="apple-input"
            disabled={!listo || clasificando}
            onChange={elegir}
          />
          {!listo && !error && <p className="field-label">Cargando modelo…</p>}
          {foto && (
            <img ref={img} src={foto} onLoad={clasificar} alt="Foto a clasificar"
                 style={{ marginTop: 16, maxWidth: '100%', maxHeight: 320, borderRadius: 12 }} />
          )}
          {error && <p role="alert" className="field-error">{error}</p>}
        </div>

        <div className="estimar__card" aria-live="polite">
          {resultado ? (
            <>
              <p className="field-label">Resultado</p>
              <h2 className="hero-title">{NOMBRES[resultado.tipo] || resultado.tipo} · {porcentaje(resultado.confianza)} %</h2>
            </>
          ) : (
            <p className="field-label">Elige una foto para clasificarla.</p>
          )}
          <h3 className="field-label" style={{ marginTop: 24 }}>Últimas clasificaciones</h3>
          {historial.length === 0 ? (
            <p className="field-label">Todavía no hay registros.</p>
          ) : (
            <ul>
              {historial.map((c) => (
                <li key={c.id}>{NOMBRES[c.tipo] || c.tipo} · {porcentaje(c.confianza)} % · {c.origen}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
