const fs = require('fs');
const path = require('path');

// Carga de variables de entorno (.env) compatible con dotenv o fallback nativo
try {
  require('dotenv').config();
} catch (_) {
  const envPath = path.resolve(__dirname, '../.env');
  if (fs.existsSync(envPath)) {
    const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/);
    lines.forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) return;
      const [key, ...rest] = trimmed.split('=');
      if (key && process.env[key.trim()] === undefined) {
        process.env[key.trim()] = rest.join('=').trim();
      }
    });
  }
}

const express = require('express');
const cors = require('cors');
const salidasRoutes = require('./routes/salidas');
const empresasRoutes = require('./routes/empresas');
const reservasRoutes = require('./routes/reservas');

const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(cors());
app.use(express.json());

// 7. Calidad del backend: Middleware logger que imprime método, ruta y tiempo de respuesta
app.use((req, res, next) => {
  const inicio = Date.now();
  res.on('finish', () => {
    const duracion = Date.now() - inicio;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${duracion}ms)`);
  });
  next();
});

// Rutas de la API REST
app.use('/api', salidasRoutes);
app.use('/api', empresasRoutes);
app.use('/api', reservasRoutes);

// Ruta base informativa
app.get('/', (req, res) => {
  res.json({
    nombre: 'LanchaYa Iquitos API',
    version: '2.0.0',
    estado: 'activo',
    puerto: PORT,
    endpoints: [
      'GET /api/salidas',
      'GET /api/salidas/:id',
      'POST /api/salidas',
      'PUT /api/salidas/:id',
      'PATCH /api/salidas/:id/estado',
      'DELETE /api/salidas/:id',
      'GET /api/destinos',
      'GET /api/empresas',
      'POST /api/empresas',
      'PUT /api/empresas/:id',
      'DELETE /api/empresas/:id',
      'GET /api/empresas/:id/salidas',
      'POST /api/salidas/:id/reservas',
      'GET /api/salidas/:id/reservas',
      'GET /api/reservas/:codigo',
      'DELETE /api/reservas/:id',
      'GET /api/estadisticas'
    ]
  });
});

// Middleware para rutas no encontradas (Formato uniforme { "error": true, "mensaje": "..." })
app.use((req, res) => {
  res.status(404).json({
    error: true,
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
});

// Middleware de manejo de errores uniforme
app.use((err, req, res, next) => {
  console.error('Error en el servidor:', err);

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: true,
      mensaje: 'El cuerpo de la petición no es un JSON válido.'
    });
  }

  res.status(err.status || 500).json({
    error: true,
    mensaje: err.message || 'Error interno del servidor.'
  });
});

app.listen(PORT, () => {
  console.log(`Servidor de LanchaYa Iquitos ejecutándose en http://localhost:${PORT}`);
});
