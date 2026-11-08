const express = require('express');
const cors = require('cors');
const salidasRoutes = require('./routes/salidas');

const app = express();
const PORT = process.env.PORT || 3001;

// Middlewares globales
app.use(cors());
app.use(express.json());

// Rutas de la API
app.use('/api', salidasRoutes);

// Ruta base informativa
app.get('/', (req, res) => {
  res.json({
    nombre: 'LanchaYa Iquitos API',
    estado: 'activo',
    endpoints: [
      'GET /api/salidas',
      'GET /api/salidas/:id',
      'POST /api/salidas',
      'PUT /api/salidas/:id',
      'DELETE /api/salidas/:id',
      'GET /api/destinos'
    ]
  });
});

// Middleware para rutas no encontradas
app.use((req, res) => {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
});

// Middleware de manejo de errores
app.use((err, req, res, next) => {
  console.error('Error en el servidor:', err);

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'El cuerpo de la petición no es un JSON válido.',
      mensaje: 'El cuerpo de la petición no es un JSON válido.'
    });
  }

  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor.',
    mensaje: err.message || 'Error interno del servidor.'
  });
});

app.listen(PORT, () => {
  console.log(`Servidor de LanchaYa Iquitos ejecutándose en http://localhost:${PORT}`);
});

