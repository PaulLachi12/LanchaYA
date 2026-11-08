const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '../data/salidas.json');
const TIPOS_VALIDOS = ['lancha', 'rapido', 'deslizador'];

function leerSalidas() {
  const contenido = fs.readFileSync(DATA_PATH, 'utf-8');
  return JSON.parse(contenido);
}

function guardarSalidas(salidas) {
  fs.writeFileSync(DATA_PATH, JSON.stringify(salidas, null, 2), 'utf-8');
}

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
    return 'El formato de fechaHora no es válido (debe ser ISO 8601, ej. 2026-11-09T06:30).';
  }

  if (esCreacion && fechaObj < new Date()) {
    return 'La fecha y hora de salida (fechaHora) no puede estar en el pasado al registrar.';
  }

  return null;
}

const obtenerSalidas = (req, res, next) => {
  try {
    const { destino, fecha, tipo, busqueda } = req.query;
    let salidas = leerSalidas();

    if (destino && destino.trim() !== '') {
      const destinoNorm = destino.trim().toLowerCase();
      salidas = salidas.filter((s) => s.destino.toLowerCase() === destinoNorm);
    }

    if (fecha && fecha.trim() !== '') {
      const fechaNorm = fecha.trim();
      salidas = salidas.filter((s) => String(s.fechaHora).startsWith(fechaNorm));
    }

    if (tipo && tipo.trim() !== '') {
      const tipoNorm = tipo.trim().toLowerCase();
      salidas = salidas.filter((s) => s.tipo.toLowerCase() === tipoNorm);
    }

    if (busqueda && busqueda.trim() !== '') {
      const q = busqueda.trim().toLowerCase();
      salidas = salidas.filter(
        (s) =>
          (s.empresa && s.empresa.toLowerCase().includes(q)) ||
          (s.embarcacion && s.embarcacion.toLowerCase().includes(q))
      );
    }

    // Ordenar por fecha más próxima
    salidas.sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora));

    res.status(200).json(salidas);
  } catch (error) {
    next(error);
  }
};

const obtenerSalidaPorId = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const salidas = leerSalidas();
    const salida = salidas.find((s) => s.id === id);

    if (!salida) {
      return res.status(404).json({
        error: `No se encontró la salida con id ${req.params.id}.`,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    res.status(200).json(salida);
  } catch (error) {
    next(error);
  }
};

const crearSalida = (req, res, next) => {
  try {
    const errorValidacion = validarDatosSalida(req.body, true);
    if (errorValidacion) {
      return res.status(400).json({
        error: errorValidacion,
        mensaje: errorValidacion
      });
    }

    const salidas = leerSalidas();
    const maxId = salidas.reduce((max, s) => (s.id > max ? s.id : max), 0);

    const nuevaSalida = {
      id: maxId + 1,
      empresa: String(req.body.empresa).trim(),
      embarcacion: req.body.embarcacion ? String(req.body.embarcacion).trim() : 'Sin nombre',
      tipo: String(req.body.tipo).toLowerCase().trim(),
      destino: String(req.body.destino).trim(),
      puerto: String(req.body.puerto).trim(),
      fechaHora: String(req.body.fechaHora).trim(),
      duracionHoras: req.body.duracionHoras !== undefined && req.body.duracionHoras !== '' ? Number(req.body.duracionHoras) : 1,
      precio: Number(req.body.precio),
      cupos: req.body.cupos !== undefined && req.body.cupos !== '' ? Number(req.body.cupos) : 20
    };

    salidas.push(nuevaSalida);
    guardarSalidas(salidas);

    res.status(201).json(nuevaSalida);
  } catch (error) {
    next(error);
  }
};

const actualizarSalida = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const salidas = leerSalidas();
    const indice = salidas.findIndex((s) => s.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: `No se encontró la salida con id ${req.params.id}.`,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    const datosFusionados = {
      ...salidas[indice],
      ...req.body
    };

    const errorValidacion = validarDatosSalida(datosFusionados, false);
    if (errorValidacion) {
      return res.status(400).json({
        error: errorValidacion,
        mensaje: errorValidacion
      });
    }

    const salidaActualizada = {
      id,
      empresa: String(datosFusionados.empresa).trim(),
      embarcacion: datosFusionados.embarcacion ? String(datosFusionados.embarcacion).trim() : 'Sin nombre',
      tipo: String(datosFusionados.tipo).toLowerCase().trim(),
      destino: String(datosFusionados.destino).trim(),
      puerto: String(datosFusionados.puerto).trim(),
      fechaHora: String(datosFusionados.fechaHora).trim(),
      duracionHoras: datosFusionados.duracionHoras !== undefined && datosFusionados.duracionHoras !== '' ? Number(datosFusionados.duracionHoras) : salidas[indice].duracionHoras,
      precio: Number(datosFusionados.precio),
      cupos: datosFusionados.cupos !== undefined && datosFusionados.cupos !== '' ? Number(datosFusionados.cupos) : salidas[indice].cupos
    };

    salidas[indice] = salidaActualizada;
    guardarSalidas(salidas);

    res.status(200).json(salidaActualizada);
  } catch (error) {
    next(error);
  }
};

const eliminarSalida = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const salidas = leerSalidas();
    const indice = salidas.findIndex((s) => s.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: `No se encontró la salida con id ${req.params.id}.`,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    salidas.splice(indice, 1);
    guardarSalidas(salidas);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const obtenerDestinos = (req, res, next) => {
  try {
    const salidas = leerSalidas();
    const destinosUnicos = [...new Set(salidas.map((s) => s.destino.trim()).filter(Boolean))].sort((a, b) =>
      a.localeCompare(b, 'es')
    );

    res.status(200).json(destinosUnicos);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerSalidas,
  obtenerSalidaPorId,
  crearSalida,
  actualizarSalida,
  eliminarSalida,
  obtenerDestinos
};

