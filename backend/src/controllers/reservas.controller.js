const {
  leerReservas,
  guardarReservas,
  leerSalidas,
  guardarSalidas
} = require('../utils/storage');
const { validarDatosReserva } = require('../validators');

function generarCodigoReserva(reservasExistentes) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let codigo = '';
  let intentos = 0;

  do {
    let sufijo = '';
    for (let i = 0; i < 5; i += 1) {
      sufijo += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    codigo = `LY-${sufijo}`;
    intentos += 1;
  } while (reservasExistentes.some((r) => r.codigo === codigo) && intentos < 50);

  return codigo;
}

const obtenerReservasPorSalida = (req, res, next) => {
  try {
    const salidaId = Number(req.params.id);
    const salidas = leerSalidas();
    const salida = salidas.find((s) => s.id === salidaId);

    if (!salida) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    const reservas = leerReservas().filter((r) => Number(r.salidaId) === salidaId);
    res.status(200).json(reservas);
  } catch (error) {
    next(error);
  }
};

const crearReservaEnSalida = (req, res, next) => {
  try {
    const salidaId = Number(req.params.id);
    const salidas = leerSalidas();
    const idxSalida = salidas.findIndex((s) => s.id === salidaId);

    if (idxSalida === -1) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    const salida = salidas[idxSalida];
    const estadoActual = (salida.estado || 'programada').toLowerCase();

    // Regla del PDF: una salida zarpó o cancelada no acepta reservas
    if (estadoActual === 'zarpó' || estadoActual === 'cancelada') {
      return res.status(409).json({
        error: true,
        mensaje: `No se pueden registrar reservas porque la salida está en estado "${salida.estado}".`
      });
    }

    const errorValidacion = validarDatosReserva(req.body);
    if (errorValidacion) {
      return res.status(400).json({
        error: true,
        mensaje: errorValidacion
      });
    }

    const cantidad = Number(req.body.cantidad);
    const cuposDisponibles = Number(salida.cupos) || 0;

    // Regla del PDF: Validar que haya cupos suficientes; responder 409 si no alcanza
    if (cantidad > cuposDisponibles) {
      return res.status(409).json({
        error: true,
        mensaje: `Cupos insuficientes. Solicitaste ${cantidad} pasaje(s), pero solo quedan ${cuposDisponibles} disponible(s).`
      });
    }

    const reservas = leerReservas();
    const maxId = reservas.reduce((max, r) => (r.id > max ? r.id : max), 0);
    const codigo = generarCodigoReserva(reservas);

    const nuevaReserva = {
      id: maxId + 1,
      salidaId,
      codigo,
      nombre: String(req.body.nombre).trim(),
      dni: String(req.body.dni).trim(),
      telefono: String(req.body.telefono).trim(),
      cantidad,
      fechaReserva: new Date().toISOString()
    };

    // Descontar cupos de la salida
    salidas[idxSalida].cupos = cuposDisponibles - cantidad;
    if (!salidas[idxSalida].cuposTotales) {
      salidas[idxSalida].cuposTotales = cuposDisponibles;
    }

    guardarSalidas(salidas);
    reservas.push(nuevaReserva);
    guardarReservas(reservas);

    res.status(201).json({
      ...nuevaReserva,
      salida: {
        id: salida.id,
        empresa: salida.empresa,
        embarcacion: salida.embarcacion,
        destino: salida.destino,
        puerto: salida.puerto,
        fechaHora: salida.fechaHora,
        precio: salida.precio,
        totalPagar: Number((Number(salida.precio) * cantidad).toFixed(2))
      }
    });
  } catch (error) {
    next(error);
  }
};

const obtenerReservaPorCodigo = (req, res, next) => {
  try {
    const codigoParam = String(req.params.codigo || '').trim().toUpperCase();
    const reservas = leerReservas();
    const reserva = reservas.find((r) => String(r.codigo).toUpperCase() === codigoParam);

    if (!reserva) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró ninguna reserva con el código ${codigoParam}.`
      });
    }

    const salidas = leerSalidas();
    const salida = salidas.find((s) => s.id === Number(reserva.salidaId)) || null;

    res.status(200).json({
      ...reserva,
      salida
    });
  } catch (error) {
    next(error);
  }
};

const eliminarReserva = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const reservas = leerReservas();
    const indice = reservas.findIndex((r) => r.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la reserva con id ${req.params.id}.`
      });
    }

    const reservaCancelada = reservas[indice];
    const salidas = leerSalidas();
    const idxSalida = salidas.findIndex((s) => s.id === Number(reservaCancelada.salidaId));

    // Regla del PDF: al cancelar, el cupo vuelve
    if (idxSalida !== -1) {
      const cuposActuales = Number(salidas[idxSalida].cupos) || 0;
      const nuevosCupos = cuposActuales + (Number(reservaCancelada.cantidad) || 0);
      salidas[idxSalida].cupos = nuevosCupos;
      if (salidas[idxSalida].cuposTotales && nuevosCupos > salidas[idxSalida].cuposTotales) {
        salidas[idxSalida].cuposTotales = nuevosCupos;
      }
      guardarSalidas(salidas);
    }

    reservas.splice(indice, 1);
    guardarReservas(reservas);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerReservasPorSalida,
  crearReservaEnSalida,
  obtenerReservaPorCodigo,
  eliminarReserva
};
