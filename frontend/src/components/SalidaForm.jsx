import React, { useState, useEffect } from 'react';

const PUERTOS_SUGERIDOS = [
  'Puerto Productores',
  'Puerto Henry',
  'Puerto Masusa',
  'Puerto Bellavista Nanay',
  'Puerto Enapu'
];

const DESTINOS_SUGERIDOS = [
  'Nauta',
  'Requena',
  'Yurimaguas',
  'Pucallpa',
  'Santa Rosa',
  'Caballococha',
  'Contamana',
  'Pebas',
  'Mazán'
];

const ESTADO_INICIAL = {
  empresa: '',
  embarcacion: '',
  tipo: 'rapido',
  destino: '',
  puerto: 'Puerto Productores',
  fechaHora: '',
  duracionHoras: '',
  precio: '',
  cupos: ''
};

function formatearParaInputDateTime(isoStr) {
  if (!isoStr) return '';
  // Toma los primeros 16 caracteres YYYY-MM-DDTHH:mm
  return String(isoStr).slice(0, 16);
}

export default function SalidaForm({
  salidaEditar,
  onGuardar,
  onCancelar,
  enviando
}) {
  const [formData, setFormData] = useState(ESTADO_INICIAL);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState('');

  const esEdicion = Boolean(salidaEditar);

  useEffect(() => {
    if (salidaEditar) {
      setFormData({
        empresa: salidaEditar.empresa || '',
        embarcacion: salidaEditar.embarcacion || '',
        tipo: salidaEditar.tipo || 'rapido',
        destino: salidaEditar.destino || '',
        puerto: salidaEditar.puerto || 'Puerto Productores',
        fechaHora: formatearParaInputDateTime(salidaEditar.fechaHora),
        duracionHoras: salidaEditar.duracionHoras ?? '',
        precio: salidaEditar.precio ?? '',
        cupos: salidaEditar.cupos ?? ''
      });
    } else {
      // Sugerir mañana a las 06:00 por defecto al crear
      const manana = new Date();
      manana.setDate(manana.getDate() + 1);
      manana.setHours(6, 0, 0, 0);
      const offset = manana.getTimezoneOffset() * 60000;
      const localISOTime = new Date(manana - offset).toISOString().slice(0, 16);

      setFormData({
        ...ESTADO_INICIAL,
        fechaHora: localISOTime,
        duracionHoras: '2',
        cupos: '35'
      });
    }
    setErrores({});
    setErrorServidor('');
  }, [salidaEditar]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errores[name]) {
      setErrores((prev) => ({ ...prev, [name]: '' }));
    }
    if (errorServidor) {
      setErrorServidor('');
    }
  };

  const validarFormulario = () => {
    const nuevosErrores = {};

    if (!formData.empresa.trim()) {
      nuevosErrores.empresa = 'La empresa es obligatoria.';
    }

    if (!formData.destino.trim()) {
      nuevosErrores.destino = 'El destino es obligatorio.';
    }

    if (!formData.puerto.trim()) {
      nuevosErrores.puerto = 'El puerto de embarque es obligatorio.';
    }

    if (!formData.fechaHora.trim()) {
      nuevosErrores.fechaHora = 'La fecha y hora de salida son obligatorias.';
    } else {
      const fechaSeleccionada = new Date(formData.fechaHora);
      if (Number.isNaN(fechaSeleccionada.getTime())) {
        nuevosErrores.fechaHora = 'Formato de fecha y hora inválido.';
      } else if (!esEdicion && fechaSeleccionada < new Date()) {
        nuevosErrores.fechaHora = 'La fecha y hora no pueden estar en el pasado al registrar.';
      }
    }

    const precioNum = Number(formData.precio);
    if (formData.precio === '' || Number.isNaN(precioNum) || precioNum <= 0) {
      nuevosErrores.precio = 'El precio debe ser un número mayor que 0.';
    }

    if (!['lancha', 'rapido', 'deslizador'].includes(formData.tipo)) {
      nuevosErrores.tipo = 'Seleccione un tipo válido (lancha, rapido, deslizador).';
    }

    if (formData.duracionHoras !== '' && Number(formData.duracionHoras) <= 0) {
      nuevosErrores.duracionHoras = 'La duración debe ser mayor a 0 horas.';
    }

    if (formData.cupos !== '' && Number(formData.cupos) < 0) {
      nuevosErrores.cupos = 'Los cupos no pueden ser negativos.';
    }

    setErrores(nuevosErrores);
    return Object.keys(nuevosErrores).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorServidor('');

    if (!validarFormulario()) {
      return;
    }

    try {
      await onGuardar({
        empresa: formData.empresa.trim(),
        embarcacion: formData.embarcacion.trim() || 'Embarcación Principal',
        tipo: formData.tipo,
        destino: formData.destino.trim(),
        puerto: formData.puerto.trim(),
        fechaHora: formData.fechaHora,
        duracionHoras: formData.duracionHoras !== '' ? Number(formData.duracionHoras) : 2,
        precio: Number(formData.precio),
        cupos: formData.cupos !== '' ? Number(formData.cupos) : 30
      });
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.mensaje ||
        err.message ||
        'Ocurrió un error al guardar la salida.';
      setErrorServidor(msg);
    }
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="form-titulo">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="form-titulo">
            {esEdicion ? '✏️ Editar Salida Fluvial' : '➕ Registrar Nueva Salida'}
          </h2>
          <button
            type="button"
            className="btn-cerrar-modal"
            onClick={onCancelar}
            aria-label="Cerrar formulario"
          >
            ✕
          </button>
        </div>

        {errorServidor && (
          <div className="alerta-error" role="alert">
            ⚠️ {errorServidor}
          </div>
        )}

        <form onSubmit={handleSubmit} className="salida-form" noValidate>
          <div className="form-grid">
            <div className="form-campo">
              <label htmlFor="empresa">
                Empresa Fluvial <span className="obligatorio">*</span>
              </label>
              <input
                id="empresa"
                name="empresa"
                type="text"
                placeholder="Ej. Transportes Río Itaya"
                value={formData.empresa}
                onChange={handleChange}
                className={errores.empresa ? 'input-error' : ''}
              />
              {errores.empresa && <span className="texto-error">{errores.empresa}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="embarcacion">Nombre de Embarcación</label>
              <input
                id="embarcacion"
                name="embarcacion"
                type="text"
                placeholder="Ej. Don José II"
                value={formData.embarcacion}
                onChange={handleChange}
              />
            </div>

            <div className="form-campo">
              <label htmlFor="tipo">
                Tipo de Embarcación <span className="obligatorio">*</span>
              </label>
              <select
                id="tipo"
                name="tipo"
                value={formData.tipo}
                onChange={handleChange}
                className={errores.tipo ? 'input-error' : ''}
              >
                <option value="rapido">🚤 Rápido</option>
                <option value="lancha">🚢 Lancha (Motonave)</option>
                <option value="deslizador">⚡ Deslizador</option>
              </select>
              {errores.tipo && <span className="texto-error">{errores.tipo}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="destino">
                Destino <span className="obligatorio">*</span>
              </label>
              <input
                id="destino"
                name="destino"
                type="text"
                list="lista-destinos-sugeridos"
                placeholder="Ej. Nauta, Requena, Yurimaguas..."
                value={formData.destino}
                onChange={handleChange}
                className={errores.destino ? 'input-error' : ''}
              />
              <datalist id="lista-destinos-sugeridos">
                {DESTINOS_SUGERIDOS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
              {errores.destino && <span className="texto-error">{errores.destino}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="puerto">
                Puerto de Salida (Iquitos) <span className="obligatorio">*</span>
              </label>
              <input
                id="puerto"
                name="puerto"
                type="text"
                list="lista-puertos-sugeridos"
                placeholder="Ej. Puerto Productores, Puerto Henry..."
                value={formData.puerto}
                onChange={handleChange}
                className={errores.puerto ? 'input-error' : ''}
              />
              <datalist id="lista-puertos-sugeridos">
                {PUERTOS_SUGERIDOS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
              {errores.puerto && <span className="texto-error">{errores.puerto}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="fechaHora">
                Fecha y Hora de Salida <span className="obligatorio">*</span>
              </label>
              <input
                id="fechaHora"
                name="fechaHora"
                type="datetime-local"
                value={formData.fechaHora}
                onChange={handleChange}
                className={errores.fechaHora ? 'input-error' : ''}
              />
              {errores.fechaHora && <span className="texto-error">{errores.fechaHora}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="precio">
                Precio del Pasaje (S/) <span className="obligatorio">*</span>
              </label>
              <input
                id="precio"
                name="precio"
                type="number"
                min="1"
                step="0.5"
                placeholder="Ej. 50"
                value={formData.precio}
                onChange={handleChange}
                className={errores.precio ? 'input-error' : ''}
              />
              {errores.precio && <span className="texto-error">{errores.precio}</span>}
            </div>

            <div className="form-campo">
              <label htmlFor="duracionHoras">Duración Estimada (horas)</label>
              <input
                id="duracionHoras"
                name="duracionHoras"
                type="number"
                min="0.5"
                step="0.5"
                placeholder="Ej. 4"
                value={formData.duracionHoras}
                onChange={handleChange}
                className={errores.duracionHoras ? 'input-error' : ''}
              />
              {errores.duracionHoras && (
                <span className="texto-error">{errores.duracionHoras}</span>
              )}
            </div>

            <div className="form-campo">
              <label htmlFor="cupos">Cupos Disponibles</label>
              <input
                id="cupos"
                name="cupos"
                type="number"
                min="0"
                step="1"
                placeholder="Ej. 30"
                value={formData.cupos}
                onChange={handleChange}
                className={errores.cupos ? 'input-error' : ''}
              />
              {errores.cupos && <span className="texto-error">{errores.cupos}</span>}
            </div>
          </div>

          <div className="form-acciones">
            <button
              type="button"
              className="btn-secundario"
              onClick={onCancelar}
              disabled={enviando}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primario" disabled={enviando}>
              {enviando
                ? 'Guardando...'
                : esEdicion
                ? 'Guardar Cambios'
                : 'Registrar Salida'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

