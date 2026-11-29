import json
import math
import os
from functools import lru_cache
from pathlib import Path

CARPETA = Path(os.getenv("LANCHAYA_MODELOS", Path(__file__).parent / "modelos"))

ARCHIVOS_KERAS = ("modelo_tiempo.keras", "preprocesador.joblib", "metadata.json")
ARCHIVOS_NUMPY = ("modelo_numpy.npz", "preprocesador_numpy.json", "metadata.json")


class ModeloNoDisponible(Exception):
    pass


class RutaDesconocida(Exception):
    pass


class ModeloNumpy:
    """La misma red entrenada en Colab, evaluada solo con NumPy (sin TensorFlow).

    Usa los pesos de modelo_tiempo.keras y los parámetros del preprocesador de scikit-learn,
    exportados con ml/exportar_numpy.py. Reproduce OneHotEncoder(handle_unknown="ignore"),
    StandardScaler y las capas Dense(64, relu) -> Dense(32, relu) -> Dense(1, softplus).
    """

    def __init__(self, pesos, preprocesador):
        import numpy as np

        self.np = np
        self.capas = [
            (pesos[f"k{i}"].astype("float32"), pesos[f"b{i}"].astype("float32"), activacion)
            for i, activacion in enumerate(preprocesador["activaciones"])
        ]
        self.categoricas = preprocesador["categoricas"]
        self.numericas = preprocesador["numericas"]

    def transformar(self, fila):
        np = self.np
        partes = []
        for col in self.categoricas:  # OneHotEncoder: valor desconocido -> todo ceros
            vector = np.zeros(len(col["categorias"]), dtype="float32")
            if fila[col["columna"]] in col["categorias"]:
                vector[col["categorias"].index(fila[col["columna"]])] = 1.0
            partes.append(vector)
        for col in self.numericas:  # StandardScaler
            partes.append(np.array([(float(fila[col["columna"]]) - col["media"]) / col["escala"]], dtype="float32"))
        return np.concatenate(partes)

    def predecir(self, fila):
        np = self.np
        x = self.transformar(fila)
        for kernel, sesgo, activacion in self.capas:
            x = x @ kernel + sesgo
            if activacion == "relu":
                x = np.maximum(x, 0)
            elif activacion == "softplus":
                x = np.logaddexp(0, x)
        return float(x[0])


@lru_cache(maxsize=1)
def cargar():
    """Devuelve (modelo, preprocesador, metadata). Usa Keras si está instalado; si no, NumPy."""
    meta_archivo = CARPETA / "metadata.json"
    if not meta_archivo.is_file():
        raise ModeloNoDisponible("El modelo todavía no está disponible.")
    meta = json.loads(meta_archivo.read_text(encoding="utf-8"))

    if all((CARPETA / n).is_file() for n in ARCHIVOS_KERAS):
        try:
            import joblib
            import keras

            return (
                keras.models.load_model(CARPETA / ARCHIVOS_KERAS[0], compile=False),
                joblib.load(CARPETA / ARCHIVOS_KERAS[1]),
                meta,
            )
        except ImportError:
            pass  # TensorFlow/Keras no instalados: se intenta con NumPy

    if all((CARPETA / n).is_file() for n in ARCHIVOS_NUMPY):
        try:
            import numpy as np

            with np.load(CARPETA / ARCHIVOS_NUMPY[0]) as pesos:
                pesos = {k: pesos[k] for k in pesos.files}
            prep = json.loads((CARPETA / ARCHIVOS_NUMPY[1]).read_text(encoding="utf-8"))
            return ModeloNumpy(pesos, prep), None, meta
        except ImportError as error:
            raise ModeloNoDisponible(f"Faltan dependencias de ML: {error.name}.") from error

    raise ModeloNoDisponible("Faltan dependencias de ML: instala TensorFlow o NumPy con los archivos exportados.")


def predecir(datos):
    modelo, prep, meta = cargar()

    fila = {**datos, "origen": datos["origen"].strip().lower(),
            "destino": datos["destino"].strip().lower()}
    rutas = meta.get("rutas_entrenamiento")
    if rutas is not None and [fila["origen"], fila["destino"]] not in rutas:
        raise RutaDesconocida("La ruta no figura en los datos de entrenamiento.")

    if isinstance(modelo, ModeloNumpy):
        horas = modelo.predecir(fila)
    else:
        import pandas as pd

        variables = prep.transform(pd.DataFrame([fila]))
        horas = float(modelo.predict(variables, verbose=0)[0][0])
    if not math.isfinite(horas) or horas <= 0:
        raise ModeloNoDisponible("El modelo no produjo una duración válida.")
    return horas, meta
