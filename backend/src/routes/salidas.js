const express = require('express');
const router = express.Router();

const {
  obtenerSalidas,
  obtenerSalidaPorId,
  crearSalida,
  actualizarSalida,
  cambiarEstadoSalida,
  eliminarSalida,
  obtenerDestinos,
  obtenerEstadisticas
} = require('../controllers/salidas.controller');

const {
  obtenerReservasPorSalida,
  crearReservaEnSalida
} = require('../controllers/reservas.controller');

// Rutas de salidas
router.get('/salidas', obtenerSalidas);
router.get('/salidas/:id', obtenerSalidaPorId);
router.post('/salidas', crearSalida);
router.put('/salidas/:id', actualizarSalida);
router.patch('/salidas/:id/estado', cambiarEstadoSalida);
router.delete('/salidas/:id', eliminarSalida);

// Reservas de una salida
router.get('/salidas/:id/reservas', obtenerReservasPorSalida);
router.post('/salidas/:id/reservas', crearReservaEnSalida);

// Destinos únicos y panel de estadísticas
router.get('/destinos', obtenerDestinos);
router.get('/estadisticas', obtenerEstadisticas);

module.exports = router;
