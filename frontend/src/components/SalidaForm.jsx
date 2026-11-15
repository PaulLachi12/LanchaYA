import React, { useState, useEffect } from 'react';
import { IconClose } from './Icons';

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

const ESTADO_VACIO = {
  empresaId: '',
  empresa: '',
  embarcacion: '',
  tipo: 'rapido',
  destino: '',
  puerto: 'Puerto Productores',
  fechaHora: '',
  duracionHoras: '',
  precio: '',
  cupos: '',
  estado: 'programada'
};

function formatParaInputDateTime(isoStr) {
  if (!isoStr) return '';
  return String(isoStr).slice(0, 16);
}

export default function SalidaForm({
  salidaEditar,
  empresas = [],
  onGuardar,
  onCancelar,
  enviando
}) {
  const [formData, setFormData] = useState(ESTADO_VACIO);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState('');

  const esEdicion = Boolean(salidaEditar);

  useEffect(() => {
    if (salidaEditar) {
      setFormData({
        empresaId: salidaEditar.empresaId ? String(salidaEditar.empresaId) : '',
        empresa: salidaEditar.empresa || '',
        embarcacion: salidaEditar.embarcacion || '',
        tipo: salidaEditar.tipo || 'rapido',
        destino: salidaEditar.destino || '',
        puerto: salidaEditar.puerto || 'Puerto Productores',
        fechaHora: formatParaInputDateTime(salidaEditar.fechaHora),
        duracionHoras: salidaEditar.duracionHoras ?? '',
        precio: salidaEditar.precio ?? '',
        cupos: salidaEditar.cupos ?? '',
        estado: salidaEditar.estado || 'programada'
      });
    } else {
      const proximoDia = new Date();
      proximoDia.setDate(proximoDia.getDate() + 1);
      proximoDia.setHours(6, 30, 0, 0);
      const tzOffset = proximoDia.getTimezoneOffset() * 60000;
      const isoLocal = new Date(proximoDia - tzOffset).toISOString().slice(0, 16);

      const primeraEmpresa = empresas[0] || null;

      setFormData({
        ...ESTADO_VACIO,
        empresaId: primeraEmpresa ? String(primeraEmpresa.id) : '',
        empresa: primeraEmpresa ? primeraEmpresa.razonSocial : '',
        puerto: primeraEmpresa ? primeraEmpresa.puertoBase : 'Puerto Productores',
        fechaHora: isoLocal,
        duracionHoras: '2',
        cupos: '30',
        estado: 'programada'
      });
    }
    setErrores({});
    setErrorServidor('');
  }, [salidaEditar, empresas]);

  const handleSelectEmpresa = (e) => {
    const val = e.target.value;
    if (val === 'otra') {
      setFormData((prev) => ({ ...prev, empresaId: '', empresa: '' }));
      return;
    }
    const emp = empresas.find((item) => String(item.id) === val);
    if (emp) {
      setFormData((prev) => ({
        ...prev,
        empresaId: String(emp.id),
        empresa: emp.razonSocial,
        puerto: emp.puertoBase || prev.puerto
      }));
      if (errores.empresa) {
        setErrores((prev) => ({ ...prev, empresa: '' }));
      }
    }
  };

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
    const errs = {};

    if (!formData.empresa.trim()) {
      errs.empresa = 'Selecciona o escribe la empresa fluvial';
    }
    if (!formData.destino.trim()) {
      errs.destino = 'Indica el destino';
    }
    if (!formData.puerto.trim()) {
      errs.puerto = 'Selecciona o escribe el puerto';
    }
    if (!formData.fechaHora.trim()) {
      errs.fechaHora = 'Indica fecha y hora de partida';
    } else {
      const fecha = new Date(formData.fechaHora);
      if (Number.isNaN(fecha.getTime())) {
        errs.fechaHora = 'Fecha no válida';
      } else if (!esEdicion && fecha < new Date()) {
        errs.fechaHora = 'La fecha no puede estar en el pasado al registrar';
      }
    }

    const p = Number(formData.precio);
    if (formData.precio === '' || Number.isNaN(p) || p <= 0) {
      errs.precio = 'Ingresa un precio mayor a 0';
    }

    if (!['lancha', 'rapido', 'deslizador'].includes(formData.tipo)) {
      errs.tipo = 'Tipo de embarcación inválido';
    }

    if (formData.duracionHoras !== '' && Number(formData.duracionHoras) <= 0) {
      errs.duracionHoras = 'Debe ser mayor a 0';
    }

    if (formData.cupos !== '' && Number(formData.cupos) < 0) {
      errs.cupos = 'Los cupos no pueden ser negativos';
    }

    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorServidor('');

    if (!validarFormulario()) return;

    try {
      await onGuardar({
        empresaId: formData.empresaId ? Number(formData.empresaId) : null,
        empresa: formData.empresa.trim(),
        embarcacion: formData.embarcacion.trim() || 'Embarcación fluvial',
        tipo: formData.tipo,
        destino: formData.destino.trim(),
        puerto: formData.puerto.trim(),
        fechaHora: formData.fechaHora,
        duracionHoras: formData.duracionHoras !== '' ? Number(formData.duracionHoras) : 2,
        precio: Number(formData.precio),
        cupos: formData.cupos !== '' ? Number(formData.cupos) : 30,
        estado: formData.estado || 'programada'
      });
    } catch (err) {
      const msg =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        err.message ||
        'No se pudo guardar la salida';
      setErrorServidor(String(msg));
    }
  };

  return (
    <div className="sheet-backdrop" onClick={onCancelar} role="presentation">
      <div
        className="sheet-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-headline"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="sheet-header">
          <div className="sheet-headline">
            <span className="sheet-eyebrow">Itinerario de Iquitos</span>
            <h2 id="modal-headline">
              {esEdicion ? 'Editar salida programada' : 'Registrar nueva salida fluvial'}
            </h2>
          </div>
          <button
            type="button"
            className="sheet-close"
            onClick={onCancelar}
            aria-label="Cerrar ventana"
          >
            <IconClose size={16} />
          </button>
        </header>

        {errorServidor && (
          <div className="notice-banner notice-banner--error" role="alert">
            {errorServidor}
          </div>
        )}

        <form onSubmit={handleSubmit} className="apple-form" noValidate>
          <div className="form-sections">
            {/* Bloque 1: Operador (Select de Empresas) y Embarcación */}
            <fieldset className="form-group">
              <legend className="form-group-title">Operador y nave</legend>
              <div className="fields-row">
                <div className="field-item">
                  <label htmlFor="select-empresa" className="field-label">
                    Empresa fluvial registrada
                  </label>
                  {empresas.length > 0 ? (
                    <select
                      id="select-empresa"
                      value={formData.empresaId || 'otra'}
                      onChange={handleSelectEmpresa}
                      className={`apple-select ${errores.empresa ? 'is-invalid' : ''}`}
                    >
                      {empresas.map((emp) => (
                        <option key={emp.id} value={String(emp.id)}>
                          {emp.razonSocial} (RUC: {emp.ruc})
                        </option>
                      ))}
                      <option value="otra">— Otra empresa manual —</option>
                    </select>
                  ) : null}

                  {(empresas.length === 0 || !formData.empresaId) && (
                    <input
                      id="empresa"
                      name="empresa"
                      type="text"
                      placeholder="Nombre de la empresa fluvial"
                      value={formData.empresa}
                      onChange={handleChange}
                      className={`apple-input ${errores.empresa ? 'is-invalid' : ''}`}
                      style={{ marginTop: empresas.length > 0 ? '6px' : '0' }}
                    />
                  )}
                  {errores.empresa && <span className="field-error">{errores.empresa}</span>}
                </div>

                <div className="field-item">
                  <label htmlFor="embarcacion" className="field-label">Embarcación</label>
                  <input
                    id="embarcacion"
                    name="embarcacion"
                    type="text"
                    placeholder="Ej. Don José II"
                    value={formData.embarcacion}
                    onChange={handleChange}
                    className="apple-input"
                  />
                </div>
              </div>

              <div className="fields-row" style={{ marginTop: '12px' }}>
                <div className="field-item">
                  <label className="field-label">Categoría de servicio</label>
                  <div className="radio-segment">
                    {[
                      { val: 'rapido', label: 'Rápido' },
                      { val: 'lancha', label: 'Lancha' },
                      { val: 'deslizador', label: 'Deslizador' }
                    ].map((item) => (
                      <label
                        key={item.val}
                        className={`radio-segment__pill ${formData.tipo === item.val ? 'is-selected' : ''}`}
                      >
                        <input
                          type="radio"
                          name="tipo"
                          value={item.val}
                          checked={formData.tipo === item.val}
                          onChange={handleChange}
                        />
                        <span>{item.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="field-item">
                  <label htmlFor="estado" className="field-label">Estado operativo</label>
                  <select
                    id="estado"
                    name="estado"
                    value={formData.estado}
                    onChange={handleChange}
                    className="apple-select"
                  >
                    <option value="programada">Programada</option>
                    <option value="abordando">Abordando</option>
                    <option value="zarpó">Zarpó</option>
                    <option value="cancelada">Cancelada</option>
                  </select>
                </div>
              </div>
            </fieldset>

            {/* Bloque 2: Ruta y Horario */}
            <fieldset className="form-group">
              <legend className="form-group-title">Ruta y horario</legend>
              <div className="fields-row">
                <div className="field-item">
                  <label htmlFor="puerto" className="field-label">Puerto de partida (Iquitos)</label>
                  <input
                    id="puerto"
                    name="puerto"
                    type="text"
                    list="datalist-puertos"
                    placeholder="Puerto Productores"
                    value={formData.puerto}
                    onChange={handleChange}
                    className={`apple-input ${errores.puerto ? 'is-invalid' : ''}`}
                  />
                  <datalist id="datalist-puertos">
                    {PUERTOS_SUGERIDOS.map((p) => (
                      <option key={p} value={p} />
                    ))}
                  </datalist>
                  {errores.puerto && <span className="field-error">{errores.puerto}</span>}
                </div>

                <div className="field-item">
                  <label htmlFor="destino" className="field-label">Destino</label>
                  <input
                    id="destino"
                    name="destino"
                    type="text"
                    list="datalist-destinos"
                    placeholder="Nauta, Requena..."
                    value={formData.destino}
                    onChange={handleChange}
                    className={`apple-input ${errores.destino ? 'is-invalid' : ''}`}
                  />
                  <datalist id="datalist-destinos">
                    {DESTINOS_SUGERIDOS.map((d) => (
                      <option key={d} value={d} />
                    ))}
                  </datalist>
                  {errores.destino && <span className="field-error">{errores.destino}</span>}
                </div>
              </div>

              <div className="fields-row">
                <div className="field-item">
                  <label htmlFor="fechaHora" className="field-label">Fecha y hora de zarpe</label>
                  <input
                    id="fechaHora"
                    name="fechaHora"
                    type="datetime-local"
                    value={formData.fechaHora}
                    onChange={handleChange}
                    className={`apple-input ${errores.fechaHora ? 'is-invalid' : ''}`}
                  />
                  {errores.fechaHora && <span className="field-error">{errores.fechaHora}</span>}
                </div>

                <div className="field-item">
                  <label htmlFor="duracionHoras" className="field-label">Duración estimada (horas)</label>
                  <input
                    id="duracionHoras"
                    name="duracionHoras"
                    type="number"
                    min="0.5"
                    step="0.5"
                    placeholder="2"
                    value={formData.duracionHoras}
                    onChange={handleChange}
                    className="apple-input"
                  />
                </div>
              </div>
            </fieldset>

            {/* Bloque 3: Pasajes y Disponibilidad */}
            <fieldset className="form-group">
              <legend className="form-group-title">Tarifa y capacidad</legend>
              <div className="fields-row">
                <div className="field-item">
                  <label htmlFor="precio" className="field-label">Tarifa por pasajero (S/)</label>
                  <input
                    id="precio"
                    name="precio"
                    type="number"
                    min="1"
                    step="0.5"
                    placeholder="30.00"
                    value={formData.precio}
                    onChange={handleChange}
                    className={`apple-input ${errores.precio ? 'is-invalid' : ''}`}
                  />
                  {errores.precio && <span className="field-error">{errores.precio}</span>}
                </div>

                <div className="field-item">
                  <label htmlFor="cupos" className="field-label">Capacidad / Cupos disponibles</label>
                  <input
                    id="cupos"
                    name="cupos"
                    type="number"
                    min="0"
                    step="1"
                    placeholder="35"
                    value={formData.cupos}
                    onChange={handleChange}
                    className="apple-input"
                  />
                </div>
              </div>
            </fieldset>
          </div>

          <footer className="sheet-actions">
            <button
              type="button"
              className="apple-btn apple-btn--ghost"
              onClick={onCancelar}
              disabled={enviando}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="apple-btn apple-btn--primary"
              disabled={enviando}
            >
              {enviando ? 'Guardando...' : esEdicion ? 'Actualizar salida' : 'Publicar salida'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
