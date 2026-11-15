const TIPOS_VALIDOS = ['lancha', 'rapido', 'deslizador'];
const ESTADOS_VALIDOS = ['programada', 'abordando', 'zarpó', 'cancelada'];

function validarDatosSalida(datos, esCreacion = true) {
  const { empresa, destino, puerto, fechaHora, precio, tipo } = datos;

  if (
    !empresa || String(empresa).trim() === '' ||
    !destino || String(destino).trim() === '' ||
    !puerto || String(puerto).trim() === '' ||
    !fechaHora || String(fechaHora).trim() === ''
  ) {
    return 'Los campos empresa, destino, puerto y fechaHora son obligatorios.';
  }

  const precioNum = Number(precio);
  if (precio === undefined || precio === null || precio === '' || Number.isNaN(precioNum) || precioNum <= 0) {
    return 'El precio debe ser un número mayor que 0.';
  }

  if (!tipo || !TIPOS_VALIDOS.includes(String(tipo).toLowerCase())) {
    return 'El tipo de embarcación solo acepta: lancha, rapido o deslizador.';
  }

  const fechaObj = new Date(fechaHora);
  if (Number.isNaN(fechaObj.getTime())) {
    return 'El formato de fechaHora no es válido (debe ser ISO 8601, ej. 2026-11-16T06:30).';
  }

  if (esCreacion && fechaObj < new Date()) {
    return 'La fecha y hora de salida (fechaHora) no puede estar en el pasado al registrar.';
  }

  if (datos.estado && !ESTADOS_VALIDOS.includes(String(datos.estado).toLowerCase())) {
    return 'El estado solo acepta: programada, abordando, zarpó o cancelada.';
  }

  return null;
}

function validarEstadoSalida(estado) {
  if (!estado || !ESTADOS_VALIDOS.includes(String(estado).toLowerCase().trim())) {
    return 'El estado es inválido. Valores permitidos: programada, abordando, zarpó, cancelada.';
  }
  return null;
}

function validarDatosEmpresa(datos) {
  const { razonSocial, ruc, telefono, puertoBase } = datos;

  if (!razonSocial || String(razonSocial).trim() === '') {
    return 'La razón social de la empresa es obligatoria.';
  }

  const rucStr = String(ruc || '').trim();
  if (!/^\d{11}$/.test(rucStr)) {
    return 'El RUC es obligatorio y debe tener exactamente 11 dígitos numéricos.';
  }

  if (!telefono || String(telefono).trim().length < 6) {
    return 'El teléfono de contacto es obligatorio.';
  }

  if (!puertoBase || String(puertoBase).trim() === '') {
    return 'El puerto base es obligatorio.';
  }

  return null;
}

function validarDatosReserva(datos) {
  const { nombre, dni, telefono, cantidad } = datos;

  if (!nombre || String(nombre).trim() === '') {
    return 'El nombre completo del pasajero es obligatorio.';
  }

  const dniStr = String(dni || '').trim();
  if (!/^\d{8}$/.test(dniStr)) {
    return 'El DNI es obligatorio y debe tener exactamente 8 dígitos numéricos.';
  }

  if (!telefono || String(telefono).trim().length < 6) {
    return 'El teléfono del pasajero es obligatorio.';
  }

  const cantNum = Number(cantidad);
  if (!cantidad || Number.isNaN(cantNum) || !Number.isInteger(cantNum) || cantNum <= 0) {
    return 'La cantidad de pasajes debe ser un número entero mayor que 0.';
  }

  return null;
}

module.exports = {
  TIPOS_VALIDOS,
  ESTADOS_VALIDOS,
  validarDatosSalida,
  validarEstadoSalida,
  validarDatosEmpresa,
  validarDatosReserva
};
