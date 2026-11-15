import React, { useState } from 'react';
import {
  crearEmpresa,
  actualizarEmpresa,
  eliminarEmpresa
} from '../services/api';
import { IconBuilding, IconEdit, IconTrash, IconEye } from './Icons';

const PUERTOS_SUGERIDOS = [
  'Puerto Productores',
  'Puerto Henry',
  'Puerto Masusa',
  'Puerto Bellavista Nanay',
  'Puerto Enapu'
];

const FORM_VACIO = {
  razonSocial: '',
  ruc: '',
  telefono: '',
  puertoBase: 'Puerto Productores'
};

export default function EmpresasView({
  empresas,
  onRecargarEmpresas,
  onVerSalidasEmpresa,
  onToast
}) {
  const [formData, setFormData] = useState(FORM_VACIO);
  const [empresaEditando, setEmpresaEditando] = useState(null);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);

  const [empresaAEliminar, setEmpresaAEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);

  const validar = () => {
    const errs = {};
    if (!formData.razonSocial.trim()) errs.razonSocial = 'La razón social es obligatoria';
    if (!/^\d{11}$/.test(formData.ruc.trim())) {
      errs.ruc = 'El RUC debe tener exactamente 11 dígitos numéricos';
    }
    if (!formData.telefono.trim() || formData.telefono.trim().length < 6) {
      errs.telefono = 'Ingresa un teléfono válido';
    }
    if (!formData.puertoBase.trim()) errs.puertoBase = 'Indica el puerto base';
    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validar()) return;

    setEnviando(true);
    try {
      const payload = {
        razonSocial: formData.razonSocial.trim(),
        ruc: formData.ruc.trim(),
        telefono: formData.telefono.trim(),
        puertoBase: formData.puertoBase.trim()
      };

      if (empresaEditando) {
        await actualizarEmpresa(empresaEditando.id, payload);
        onToast(`Empresa "${payload.razonSocial}" actualizada`, 'success');
      } else {
        await crearEmpresa(payload);
        onToast(`Empresa "${payload.razonSocial}" registrada`, 'success');
      }

      setFormData(FORM_VACIO);
      setEmpresaEditando(null);
      setErrores({});
      await onRecargarEmpresas();
    } catch (err) {
      const msg =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        'Error al guardar la empresa.';
      onToast(String(msg), 'error');
    } finally {
      setEnviando(false);
    }
  };

  const handleEditarClick = (emp) => {
    setEmpresaEditando(emp);
    setFormData({
      razonSocial: emp.razonSocial,
      ruc: emp.ruc,
      telefono: emp.telefono,
      puertoBase: emp.puertoBase
    });
    setErrores({});
  };

  const handleCancelarEdicion = () => {
    setEmpresaEditando(null);
    setFormData(FORM_VACIO);
    setErrores({});
  };

  const handleConfirmarEliminar = async () => {
    if (!empresaAEliminar) return;
    setEliminando(true);
    try {
      await eliminarEmpresa(empresaAEliminar.id);
      onToast(`Empresa "${empresaAEliminar.razonSocial}" eliminada`, 'success');
      setEmpresaAEliminar(null);
      await onRecargarEmpresas();
    } catch (err) {
      const msg =
        err.response?.data?.mensaje ||
        err.response?.data?.error ||
        'No se puede eliminar la empresa.';
      onToast(String(msg), 'error');
      setEmpresaAEliminar(null);
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="empresas-layout">
      {/* Columna izquierda: Listado de empresas */}
      <section className="empresas-list-section">
        <header className="section-header-bar">
          <div>
            <span className="sheet-eyebrow">Directorio Oficial</span>
            <h2 className="status-title">Empresas Fluviales de Iquitos ({empresas.length})</h2>
          </div>
        </header>

        <div className="empresas-grid">
          {empresas.map((emp) => (
            <article key={emp.id} className="empresa-card">
              <div className="empresa-card__top">
                <div className="empresa-icon">
                  <IconBuilding size={18} />
                </div>
                <div className="empresa-meta">
                  <h3 className="empresa-title">{emp.razonSocial}</h3>
                  <span className="empresa-ruc">RUC: {emp.ruc}</span>
                </div>
              </div>

              <div className="empresa-details">
                <div>
                  <span className="journey-label">Puerto Base</span>
                  <strong className="journey-name">{emp.puertoBase}</strong>
                </div>
                <div>
                  <span className="journey-label">Teléfono</span>
                  <strong className="journey-name">{emp.telefono}</strong>
                </div>
              </div>

              <footer className="boat-card__footer">
                <button
                  type="button"
                  className="action-btn action-btn--subtle"
                  onClick={() => onVerSalidasEmpresa(emp)}
                >
                  <IconEye size={13} />
                  <span>Ver salidas ({emp.totalSalidas ?? 0})</span>
                </button>

                <div className="card-actions">
                  <button
                    type="button"
                    className="action-btn action-btn--subtle"
                    onClick={() => handleEditarClick(emp)}
                    title="Editar empresa"
                  >
                    <IconEdit size={13} />
                  </button>
                  <button
                    type="button"
                    className="action-btn action-btn--destructive"
                    onClick={() => setEmpresaAEliminar(emp)}
                    title="Eliminar empresa"
                  >
                    <IconTrash size={13} />
                  </button>
                </div>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* Columna derecha: Formulario de registro / edición */}
      <aside className="detail-sidebar-card">
        <div className="sheet-headline" style={{ marginBottom: '14px' }}>
          <span className="sheet-eyebrow">Gestión de operadores</span>
          <h3>{empresaEditando ? 'Editar empresa fluvial' : 'Registrar nueva empresa'}</h3>
        </div>

        <form onSubmit={handleSubmit} className="reserve-form" noValidate>
          <div className="field-item">
            <label htmlFor="emp-razon" className="field-label">Razón social</label>
            <input
              id="emp-razon"
              type="text"
              placeholder="Ej. Transportes Río Napo S.A.C."
              value={formData.razonSocial}
              onChange={(e) => setFormData({ ...formData, razonSocial: e.target.value })}
              className={`apple-input ${errores.razonSocial ? 'is-invalid' : ''}`}
            />
            {errores.razonSocial && <span className="field-error">{errores.razonSocial}</span>}
          </div>

          <div className="field-item">
            <label htmlFor="emp-ruc" className="field-label">RUC (11 dígitos)</label>
            <input
              id="emp-ruc"
              type="text"
              maxLength={11}
              placeholder="Ej. 20601234567"
              value={formData.ruc}
              onChange={(e) => setFormData({ ...formData, ruc: e.target.value.replace(/\D/g, '') })}
              className={`apple-input ${errores.ruc ? 'is-invalid' : ''}`}
            />
            {errores.ruc && <span className="field-error">{errores.ruc}</span>}
          </div>

          <div className="field-item">
            <label htmlFor="emp-tel" className="field-label">Teléfono de contacto</label>
            <input
              id="emp-tel"
              type="tel"
              placeholder="Ej. 965112233"
              value={formData.telefono}
              onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
              className={`apple-input ${errores.telefono ? 'is-invalid' : ''}`}
            />
            {errores.telefono && <span className="field-error">{errores.telefono}</span>}
          </div>

          <div className="field-item">
            <label htmlFor="emp-puerto" className="field-label">Puerto base en Iquitos</label>
            <input
              id="emp-puerto"
              type="text"
              list="puertos-base-list"
              placeholder="Puerto Productores"
              value={formData.puertoBase}
              onChange={(e) => setFormData({ ...formData, puertoBase: e.target.value })}
              className={`apple-input ${errores.puertoBase ? 'is-invalid' : ''}`}
            />
            <datalist id="puertos-base-list">
              {PUERTOS_SUGERIDOS.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
            {errores.puertoBase && <span className="field-error">{errores.puertoBase}</span>}
          </div>

          <div className="sheet-actions" style={{ marginTop: '12px' }}>
            {empresaEditando && (
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={handleCancelarEdicion}
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="apple-btn apple-btn--primary"
              style={{ flex: 1 }}
              disabled={enviando}
            >
              {enviando ? 'Guardando...' : empresaEditando ? 'Guardar cambios' : 'Registrar empresa'}
            </button>
          </div>
        </form>
      </aside>

      {/* Modal de confirmación para eliminar empresa */}
      {empresaAEliminar && (
        <div className="sheet-backdrop" role="presentation">
          <div className="sheet-modal sheet-modal--narrow" role="dialog" aria-modal="true">
            <div className="sheet-headline">
              <span className="sheet-eyebrow sheet-eyebrow--danger">Validación 409</span>
              <h2>¿Eliminar empresa fluvial?</h2>
            </div>
            <p className="sheet-note">
              Se intentará eliminar <strong>{empresaAEliminar.razonSocial}</strong>. Recuerda que el sistema protege empresas con salidas futuras activas (código HTTP 409).
            </p>
            <footer className="sheet-actions">
              <button
                type="button"
                className="apple-btn apple-btn--ghost"
                onClick={() => setEmpresaAEliminar(null)}
                disabled={eliminando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="apple-btn apple-btn--destructive"
                onClick={handleConfirmarEliminar}
                disabled={eliminando}
              >
                {eliminando ? 'Verificando...' : 'Eliminar empresa'}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
