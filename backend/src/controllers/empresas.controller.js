const {
  leerEmpresas,
  guardarEmpresas,
  leerSalidas,
  guardarSalidas
} = require('../utils/storage');
const { validarDatosEmpresa } = require('../validators');

const obtenerEmpresas = (req, res, next) => {
  try {
    const empresas = leerEmpresas();
    const salidas = leerSalidas();

    const enriquecidas = empresas.map((emp) => {
      const salidasEmpresa = salidas.filter(
        (s) =>
          Number(s.empresaId) === emp.id ||
          (s.empresa && s.empresa.toLowerCase() === emp.razonSocial.toLowerCase())
      );
      return {
        ...emp,
        totalSalidas: salidasEmpresa.length
      };
    });

    res.status(200).json(enriquecidas);
  } catch (error) {
    next(error);
  }
};

const obtenerEmpresaPorId = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const empresas = leerEmpresas();
    const empresa = empresas.find((e) => e.id === id);

    if (!empresa) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la empresa con id ${req.params.id}.`
      });
    }

    res.status(200).json(empresa);
  } catch (error) {
    next(error);
  }
};

const crearEmpresa = (req, res, next) => {
  try {
    const errorValidacion = validarDatosEmpresa(req.body);
    if (errorValidacion) {
      return res.status(400).json({
        error: true,
        mensaje: errorValidacion
      });
    }

    const empresas = leerEmpresas();
    const rucNorm = String(req.body.ruc).trim();

    if (empresas.some((e) => e.ruc === rucNorm)) {
      return res.status(400).json({
        error: true,
        mensaje: `Ya existe una empresa registrada con el RUC ${rucNorm}.`
      });
    }

    const maxId = empresas.reduce((max, e) => (e.id > max ? e.id : max), 0);

    const nuevaEmpresa = {
      id: maxId + 1,
      razonSocial: String(req.body.razonSocial).trim(),
      ruc: rucNorm,
      telefono: String(req.body.telefono).trim(),
      puertoBase: String(req.body.puertoBase).trim()
    };

    empresas.push(nuevaEmpresa);
    guardarEmpresas(empresas);

    res.status(201).json(nuevaEmpresa);
  } catch (error) {
    next(error);
  }
};

const actualizarEmpresa = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const empresas = leerEmpresas();
    const indice = empresas.findIndex((e) => e.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la empresa con id ${req.params.id}.`
      });
    }

    const datosFusionados = {
      ...empresas[indice],
      ...req.body
    };

    const errorValidacion = validarDatosEmpresa(datosFusionados);
    if (errorValidacion) {
      return res.status(400).json({
        error: true,
        mensaje: errorValidacion
      });
    }

    const rucNorm = String(datosFusionados.ruc).trim();
    if (empresas.some((e) => e.id !== id && e.ruc === rucNorm)) {
      return res.status(400).json({
        error: true,
        mensaje: `Otra empresa ya utiliza el RUC ${rucNorm}.`
      });
    }

    const nombreAnterior = empresas[indice].razonSocial;
    const empresaActualizada = {
      id,
      razonSocial: String(datosFusionados.razonSocial).trim(),
      ruc: rucNorm,
      telefono: String(datosFusionados.telefono).trim(),
      puertoBase: String(datosFusionados.puertoBase).trim()
    };

    empresas[indice] = empresaActualizada;
    guardarEmpresas(empresas);

    // Sincronizar nombre en salidas vinculadas
    if (nombreAnterior !== empresaActualizada.razonSocial) {
      const salidas = leerSalidas();
      let modificado = false;
      salidas.forEach((s) => {
        if (Number(s.empresaId) === id || s.empresa === nombreAnterior) {
          s.empresa = empresaActualizada.razonSocial;
          s.empresaId = id;
          modificado = true;
        }
      });
      if (modificado) guardarSalidas(salidas);
    }

    res.status(200).json(empresaActualizada);
  } catch (error) {
    next(error);
  }
};

const eliminarEmpresa = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const empresas = leerEmpresas();
    const indice = empresas.findIndex((e) => e.id === id);

    if (indice === -1) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la empresa con id ${req.params.id}.`
      });
    }

    const empresa = empresas[indice];
    const salidas = leerSalidas();
    const ahora = new Date();

    // Regla del PDF: no se puede eliminar una empresa con salidas futuras (responder 409)
    const salidasFuturas = salidas.filter((s) => {
      const pertenece =
        Number(s.empresaId) === id ||
        (s.empresa && s.empresa.toLowerCase() === empresa.razonSocial.toLowerCase());
      if (!pertenece) return false;
      const fechaSalida = new Date(s.fechaHora);
      return fechaSalida >= ahora && s.estado !== 'cancelada' && s.estado !== 'zarpó';
    });

    if (salidasFuturas.length > 0) {
      return res.status(409).json({
        error: true,
        mensaje: `No se puede eliminar la empresa "${empresa.razonSocial}" porque tiene ${salidasFuturas.length} salida(s) futura(s) programada(s).`
      });
    }

    empresas.splice(indice, 1);
    guardarEmpresas(empresas);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
};

const obtenerSalidasPorEmpresa = (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const empresas = leerEmpresas();
    const empresa = empresas.find((e) => e.id === id);

    if (!empresa) {
      return res.status(404).json({
        error: true,
        mensaje: `No se encontró la empresa con id ${req.params.id}.`
      });
    }

    const salidas = leerSalidas().filter(
      (s) =>
        Number(s.empresaId) === id ||
        (s.empresa && s.empresa.toLowerCase() === empresa.razonSocial.toLowerCase())
    );

    salidas.sort((a, b) => new Date(a.fechaHora) - new Date(b.fechaHora));
    res.status(200).json(salidas);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  obtenerEmpresas,
  obtenerEmpresaPorId,
  crearEmpresa,
  actualizarEmpresa,
  eliminarEmpresa,
  obtenerSalidasPorEmpresa
};
