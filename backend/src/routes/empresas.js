const express = require('express');
const router = express.Router();

const {
  obtenerEmpresas,
  obtenerEmpresaPorId,
  crearEmpresa,
  actualizarEmpresa,
  eliminarEmpresa,
  obtenerSalidasPorEmpresa
} = require('../controllers/empresas.controller');

router.get('/empresas', obtenerEmpresas);
router.get('/empresas/:id', obtenerEmpresaPorId);
router.post('/empresas', crearEmpresa);
router.put('/empresas/:id', actualizarEmpresa);
router.delete('/empresas/:id', eliminarEmpresa);
router.get('/empresas/:id/salidas', obtenerSalidasPorEmpresa);

module.exports = router;
