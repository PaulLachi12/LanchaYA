const fs = require('fs');
const path = require('path');

const getSalidasPath = () => {
  if (process.env.DATA_PATH) {
    return path.resolve(process.cwd(), process.env.DATA_PATH);
  }
  return path.join(__dirname, '../data/salidas.json');
};

const getEmpresasPath = () => {
  if (process.env.EMPRESAS_PATH) {
    return path.resolve(process.cwd(), process.env.EMPRESAS_PATH);
  }
  return path.join(__dirname, '../data/empresas.json');
};

const getReservasPath = () => {
  if (process.env.RESERVAS_PATH) {
    return path.resolve(process.cwd(), process.env.RESERVAS_PATH);
  }
  return path.join(__dirname, '../data/reservas.json');
};

function leerJSON(filePath, defaultVal = []) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(defaultVal, null, 2), 'utf-8');
      return defaultVal;
    }
    const contenido = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(contenido);
  } catch (err) {
    console.error(`Error leyendo ${filePath}:`, err);
    return defaultVal;
  }
}

function guardarJSON(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

const leerSalidas = () => leerJSON(getSalidasPath(), []);
const guardarSalidas = (data) => guardarJSON(getSalidasPath(), data);

const leerEmpresas = () => leerJSON(getEmpresasPath(), []);
const guardarEmpresas = (data) => guardarJSON(getEmpresasPath(), data);

const leerReservas = () => leerJSON(getReservasPath(), []);
const guardarReservas = (data) => guardarJSON(getReservasPath(), data);

module.exports = {
  leerSalidas,
  guardarSalidas,
  leerEmpresas,
  guardarEmpresas,
  leerReservas,
  guardarReservas
};
