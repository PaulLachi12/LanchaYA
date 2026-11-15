const express = require('express');
const router = express.Router();

const {
  obtenerReservaPorCodigo,
  eliminarReserva
} = require('../controllers/reservas.controller');

router.get('/reservas/:codigo', obtenerReservaPorCodigo);
router.delete('/reservas/:id', eliminarReserva);

module.exports = router;
