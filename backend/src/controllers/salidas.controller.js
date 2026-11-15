const {
  leerSalidas,
  guardarSalidas,
  leerEmpresas,
  leerReservas
} = require('../utils/storage');
const {
  validarDatosSalida,
  validarEstadoSalida
} = require('../validators');

function normalizarSalida(s) {
  return {
    ...s,
    cuposTotales: s.cuposTotales !== undefined ? Number(s.cuposTotales) : Math.max(Number(s.cupos) || 20, 20),
    estado: s.estado || 'programada'
  };
}

const obtenerSalidas = (req, res, next) => {
  try {
    const {
      destino,
      fecha,
      tipo,
      busqueda,
      q,
      precioMin,
      precioMax,
      orden,
      dir,
      rango,
      empresaId,
      page,
      limit
    } = req.query;

    let salidas = leerSalidas().map(normalizarSalida);

    if (empresaId && String(empresaId).trim() !== '') {
      const empIdNum = Number(empresaId);
      salidas = salidas.filter((s) => Number(s.empresaId) === empIdNum);
    }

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

    const textoBusqueda = (q !== undefined ? q : busqueda) || '';
    if (textoBusqueda.trim() !== '') {
      const term = textoBusqueda.trim().toLowerCase();
      salidas = salidas.filter(
        (s) =>
          (s.empresa && s.empresa.toLowerCase().includes(term)) ||
          (s.embarcacion && s.embarcacion.toLowerCase().includes(term)) ||
          (s.destino && s.destino.toLowerCase().includes(term)) ||
          (s.puerto && s.puerto.toLowerCase().includes(term))
      );
    }

    if (precioMin !== undefined && String(precioMin).trim() !== '') {
      const min = Number(precioMin);
      if (!Number.isNaN(min)) {
        salidas = salidas.filter((s) => Number(s.precio) >= min);
      }
    }

    if (precioMax !== undefined && String(precioMax).trim() !== '') {
      const max = Number(precioMax);
      if (!Number.isNaN(max)) {
        salidas = salidas.filter((s) => Number(s.precio) <= max);
      }
    }

    if (rango === 'hoy') {
      const ahora = new Date();
      const yyyy = ahora.getFullYear();
      const mm = String(ahora.getMonth() + 1).padStart(2, '0');
      const dd = String(ahora.getDate()).padStart(2, '0');
      const prefijoHoy = `${yyyy}-${mm}-${dd}`;
      salidas = salidas.filter((s) => String(s.fechaHora).startsWith(prefijoHoy));
    } else if (rango === '48h') {
      const ahora = new Date();
      const limite48 = new Date(ahora.getTime() + 48 * 60 * 60 * 1000);
      salidas = salidas.filter((s) => {
        const f = new Date(s.fechaHora);
        return f >= ahora && f <= limite48;
      });
    }

    // Ordenamiento: ?orden=fecha|precio|duracion & dir=asc|desc
    const campoOrden = (orden || 'fecha').toLowerCase();
    const direccion = (dir || 'asc').toLowerCase() === 'desc' ? -1 : 1;

    salidas.sort((a, b) => {
      if (campoOrden === 'precio') {
        return (Number(a.precio) - Number(b.precio)) * direccion;
      }
      if (campoOrden === 'duracion' || campoOrden === 'duracionhoras') {
        return ((Number(a.duracionHoras) || 0) - (Number(b.duracionHoras) || 0)) * direccion;
      }
      return (new Date(a.fechaHora) - new Date(b.fechaHora)) * direccion;
    });

    const total = salidas.length;

    // Paginación: si se envía page o limit, aplicamos slice y exponemos cabeceras X-Total-Count
    if (page !== undefined || limit !== undefined) {
      const pageNum = Math.max(1, Number(page) || 1);
      const limitNum = Math.max(1, Number(limit) || 6);
      const totalPages = Math.max(1, Math.ceil(total / limitNum));
      const startIndex = (pageNum - 1) * limitNum;
      const items = salidas.slice(startIndex, startIndex + limitNum);

      res.set('X-Total-Count', String(total));
      res.set('X-Total-Pages', String(totalPages));
      res.set('X-Current-Page', String(pageNum));
      res.set('Access-Control-Expose-Headers', 'X-Total-Count, X-Total-Pages, X-Current-Page');

      if (req.query.envelope === 'true') {
        return res.status(200).json({
          data: items,
          total,
          page: pageNum,
          limit: limitNum,
          totalPages
        });
      }

      return res.status(200).json(items);
    }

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
        error: true,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    res.status(200).json(normalizarSalida(salida));
  } catch (error) {
    next(error);
  }
};

const crearSalida = (req, res, next) => {
  try {
    const empresas = leerEmpresas();
    const body = { ...req.body };

    // Si envía empresaId pero no nombre de empresa, autocompletar desde empresas
    if (body.empresaId && (!body.empresa || String(body.empresa).trim() === '')) {
      const emp = empresas.find((e) => e.id === Number(body.empresaId));
      if (emp) {
        body.empresa = emp.razonSocial;
        if (!body.puerto) body.puerto = emp.puertoBase;
      }
    }

    // Si envía nombre de empresa pero no empresaId, buscar coincidencia
    if (!body.empresaId && body.empresa) {
      const emp = empresas.find(
        (e) => e.razonSocial.toLowerCase() === String(body.empresa).trim().toLowerCase()
      );
      if (emp) {
        body.empresaId = emp.id;
      }
    }

    const errorValidacion = validarDatosSalida(body, true);
    if (errorValidacion) {
      return res.status(400).json({
        error: true,
        mensaje: errorValidacion
      });
    }

    const salidas = leerSalidas();
    const maxId = salidas.reduce((max, s) => (s.id > max ? s.id : max), 0);
    const cuposIniciales = body.cupos !== undefined && body.cupos !== '' ? Number(body.cupos) : 30;
    const cuposTotales =
      body.cuposTotales !== undefined && body.cuposTotales !== ''
        ? Number(body.cuposTotales)
        : cuposIniciales;

    const nuevaSalida = {
      id: maxId + 1,
      empresaId: body.empresaId ? Number(body.empresaId) : null,
      empresa: String(body.empresa).trim(),
      embarcacion: body.embarcacion ? String(body.embarcacion).trim() : 'Embarcación fluvial',
      tipo: String(body.tipo).toLowerCase().trim(),
      destino: String(body.destino).trim(),
      puerto: String(body.puerto).trim(),
      fechaHora: String(body.fechaHora).trim(),
      duracionHoras:
        body.duracionHoras !== undefined && body.duracionHoras !== ''
          ? Number(body.duracionHoras)
          : 2,
      precio: Number(body.precio),
      cupos: cuposIniciales,
      cuposTotales: Math.max(cuposTotales, cuposIniciales),
      estado: body.estado ? String(body.estado).toLowerCase().trim() : 'programada'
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
        error: true,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    const empresas = leerEmpresas();
    const body = { ...req.body };

    if (body.empresaId) {
      const emp = empresas.find((e) => e.id === Number(body.empresaId));
      if (emp && !body.empresa) {
        body.empresa = emp.razonSocial;
      }
    }

    const datosFusionados = {
      ...salidas[indice],
      ...body
    };

    const errorValidacion = validarDatosSalida(datosFusionados, false);
    if (errorValidacion) {
      return res.status(400).json({
        error: true,
        mensaje: errorValidacion
      });
    }

    const nuevoCupos =
      datosFusionados.cupos !== undefined && datosFusionados.cupos !== ''
        ? Number(datosFusionados.cupos)
        : salidas[indice].cupos;

    const prevTotales = salidas[indice].cuposTotales || salidas[indice].cupos || 30;
    const nuevoTotales =
      datosFusionados.cuposTotales !== undefined && datosFusionados.cuposTotales !== ''
        ? Number(datosFusionados.cuposTotales)
        : Math.max(prevTotales, nuevoCupos);

    const salidaActualizada = {
      id,
      empresaId:
        datosFusionados.empresaId !== undefined
          ? Number(datosFusionados.empresaId) || null
          : salidas[indice].empresaId || null,
      empresa: String(datosFusionados.empresa).trim(),
      embarcacion: datosFusionados.embarcacion
        ? String(datosFusionados.embarcacion).trim()
        : 'Embarcación fluvial',
      tipo: String(datosFusionados.tipo).toLowerCase().trim(),
      destino: String(datosFusionados.destino).trim(),
      puerto: String(datosFusionados.puerto).trim(),
      fechaHora: String(datosFusionados.fechaHora).trim(),
      duracionHoras:
        datosFusionados.duracionHoras !== undefined && datosFusionados.duracionHoras !== ''
          ? Number(datosFusionados.duracionHoras)
          : salidas[indice].duracionHoras,
      precio: Number(datosFusionados.precio),
      cupos: nuevoCupos,
      cuposTotales: Math.max(nuevoTotales, nuevoCupos),
      estado: datosFusionados.estado
        ? String(datosFusionados.estado).toLowerCase().trim()
        : salidas[indice].estado || 'programada'
    };

    salidas[indice] = salidaActualizada;
    guardarSalidas(salidas);

    res.status(200).json(salidaActualizada);
  } catch (error) {
    next(error);
  }
};

const cambiarEstadoSalida = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { estado } = req.body;

    const errorEstado = validarEstadoSalida(estado);
    if (errorEstado) {
      return res.status(400).json({
        error: true,
        mensaje: errorEstado
      });
    }

    const salidas = leerSalidas();
    const indice = salidas.findIndex((s) => s.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la salida con id ${req.params.id}.`
      });
    }

    salidas[indice] = {
      ...normalizarSalida(salidas[indice]),
      estado: String(estado).toLowerCase().trim()
    };

    guardarSalidas(salidas);
    res.status(200).json(salidas[indice]);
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
        error: true,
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
    const destinosUnicos = [...new Set(salidas.map((s) => s.destino.trim()).filter(Boolean))].sort(
      (a, b) => a.localeCompare(b, 'es')
    );

    res.status(200).json(destinosUnicos);
  } catch (error) {
    next(error);
  }
};

const obtenerEstadisticas = (req, res, next) => {
  try {
    const salidas = leerSalidas().map(normalizarSalida);
    const reservas = leerReservas();

    const salidasPorDestinoMap = {};
    const preciosPorDestinoMap = {};
    const salidasPorTipo = {
      rapido: 0,
      lancha: 0,
      deslizador: 0
    };
    const salidasPorEstado = {
      programada: 0,
      abordando: 0,
      zarpó: 0,
      cancelada: 0
    };

    let cuposDisponiblesTotales = 0;
    let capacidadTotal = 0;

    salidas.forEach((s) => {
      const dest = s.destino || 'Otro';
      salidasPorDestinoMap[dest] = (salidasPorDestinoMap[dest] || 0) + 1;

      if (!preciosPorDestinoMap[dest]) {
        preciosPorDestinoMap[dest] = { suma: 0, count: 0 };
      }
      preciosPorDestinoMap[dest].suma += Number(s.precio) || 0;
      preciosPorDestinoMap[dest].count += 1;

      const t = (s.tipo || '').toLowerCase();
      if (salidasPorTipo[t] !== undefined) {
        salidasPorTipo[t] += 1;
      } else {
        salidasPorTipo[t] = 1;
      }

      const est = s.estado || 'programada';
      salidasPorEstado[est] = (salidasPorEstado[est] || 0) + 1;

      const disp = Number(s.cupos) || 0;
      const tot = Math.max(Number(s.cuposTotales) || disp, disp);
      cuposDisponiblesTotales += disp;
      capacidadTotal += tot;
    });

    const totalCuposReservadosEnReservas = reservas.reduce(
      (acc, r) => acc + (Number(r.cantidad) || 0),
      0
    );
    const cuposOcupadosDiferencia = Math.max(0, capacidadTotal - cuposDisponiblesTotales);
    const cuposReservados = Math.max(totalCuposReservadosEnReservas, cuposOcupadosDiferencia);

    const porDestino = Object.keys(salidasPorDestinoMap)
      .map((destino) => ({
        destino,
        totalSalidas: salidasPorDestinoMap[destino],
        precioPromedio: Number(
          (preciosPorDestinoMap[destino].suma / preciosPorDestinoMap[destino].count).toFixed(2)
        )
      }))
      .sort((a, b) => b.totalSalidas - a.totalSalidas);

    const precioPromedioPorDestino = {};
    porDestino.forEach((item) => {
      precioPromedioPorDestino[item.destino] = item.precioPromedio;
    });

    const precioGeneralPromedio =
      salidas.length > 0
        ? Number(
            (
              salidas.reduce((acc, s) => acc + (Number(s.precio) || 0), 0) / salidas.length
            ).toFixed(2)
          )
        : 0;

    res.status(200).json({
      totalSalidas: salidas.length,
      totalReservas: reservas.length,
      cuposReservados,
      cuposDisponiblesTotales,
      capacidadTotal,
      precioGeneralPromedio,
      salidasPorDestino: salidasPorDestinoMap,
      precioPromedioPorDestino,
      porDestino,
      salidasPorTipo,
      salidasPorEstado
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerSalidas,
  obtenerSalidaPorId,
  crearSalida,
  actualizarSalida,
  cambiarEstadoSalida,
  eliminarSalida,
  obtenerDestinos,
  obtenerEstadisticas
};
