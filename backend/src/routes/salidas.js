const express = require('express');
const router = express.Router();
const {
  obtenerSalidas,
  obtenerSalidaPorId,
  crearSalida,
  actualizarSalida,
  eliminarSalida,
  obtenerDestinos
} = require('../controllers/salidas.controller');

// Rutas de salidas
router.get('/salidas', obtenerSalidas);
router.get('/salidas/:id', obtenerSalidaPorId);
router.post('/salidas', crearSalida);
router.put('/salidas/:id', actualizarSalida);
router.delete('/salidas/:id', eliminarSalida);

// Ruta de destinos únicos
router.get('/destinos', obtenerDestinos);

module.exports = router;

