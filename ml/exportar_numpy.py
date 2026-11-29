"""Exporta el modelo entrenado en Colab a NumPy para servirlo en Django sin TensorFlow.

Lee lanchaya-ml/prediccion/modelos/ (modelo_tiempo.keras + preprocesador.joblib), escribe
modelo_numpy.npz y preprocesador_numpy.json en esa misma carpeta y comprueba que el MAE de
prueba recalculado con NumPy coincide con el de Colab (metadata.json).

Solo necesita numpy, h5py y joblib (no TensorFlow ni scikit-learn):
    pip install numpy h5py joblib
    python ml/exportar_numpy.py
"""
import csv
import io
import json
import sys
import zipfile
from pathlib import Path

import h5py
import numpy as np
from joblib.numpy_pickle import NumpyUnpickler

RAIZ = Path(__file__).resolve().parent.parent
MODELOS = RAIZ / "lanchaya-ml" / "prediccion" / "modelos"
sys.path.insert(0, str(RAIZ / "lanchaya-ml"))
from prediccion.ml import ModeloNumpy  # noqa: E402  (importa solo la biblioteca estándar)


class Registro:
    """Sustituye a las clases de scikit-learn al leer el .joblib: solo guarda sus atributos."""

    def __init__(self, *args, **kwargs):
        pass

    def __setstate__(self, estado):
        self.__dict__.update(estado)


class LectorSinSklearn(NumpyUnpickler):
    def find_class(self, modulo, nombre):
        if modulo.startswith("sklearn"):
            return Registro
        return super().find_class(modulo, nombre)


def leer_preprocesador(ruta):
    with open(ruta, "rb") as f:
        prep = LectorSinSklearn(str(ruta), f, True).load()
    cat = escala = None
    columnas_cat = columnas_num = None
    for nombre, transformador, columnas in prep.transformers_:
        if nombre == "cat":
            cat, columnas_cat = transformador, list(columnas)
        elif nombre == "num":
            escala, columnas_num = transformador, list(columnas)
    assert cat is not None and escala is not None, "El preprocesador no tiene los bloques cat y num."
    return {
        "categoricas": [
            {"columna": c, "categorias": [str(v) for v in cats]}
            for c, cats in zip(columnas_cat, cat.categories_)
        ],
        "numericas": [
            {"columna": c, "media": float(m), "escala": float(e)}
            for c, m, e in zip(columnas_num, escala.mean_, escala.scale_)
        ],
    }


def leer_pesos(ruta):
    with zipfile.ZipFile(ruta) as z:
        config = json.loads(z.read("config.json"))
        h5 = h5py.File(io.BytesIO(z.read("model.weights.h5")), "r")
    pesos, activaciones = {}, []
    densas = [c for c in config["config"]["layers"] if c["class_name"] == "Dense"]
    for i, capa in enumerate(densas):
        variables = h5["layers"][capa["config"]["name"]]["vars"]
        pesos[f"k{i}"] = np.array(variables["0"])
        pesos[f"b{i}"] = np.array(variables["1"])
        activaciones.append(capa["config"]["activation"])
    return pesos, activaciones


def verificar(pesos, prep):
    """Recalcula el MAE de prueba con NumPy y lo compara con el de Colab.

    Repite el cuaderno: limpieza, train_test_split(test_size=0.2, random_state=42)
    (que es una permutación con RandomState(42): los primeros 20 % son la prueba).
    """
    meta = json.loads((MODELOS / "metadata.json").read_text(encoding="utf-8"))
    with open(RAIZ / "ml" / "viajes.csv", encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    limpias = []
    for r in filas:
        r = {k: (v or "").strip().lower() if k not in ("distancia_km", "duracion_horas") else v for k, v in r.items()}
        r["tipo_embarcacion"] = r["tipo_embarcacion"].replace("rápido", "rapido")
        try:
            r["distancia_km"] = float(r["distancia_km"])
            r["duracion_horas"] = float(r["duracion_horas"])
        except ValueError:
            continue
        if 1 <= r["distancia_km"] <= 3000 and r["duracion_horas"] > 0:
            limpias.append(r)
    assert len(limpias) == meta["filas"], f"Filas: {len(limpias)} en el CSV, {meta['filas']} en metadata."

    n = len(limpias)
    n_prueba = int(np.ceil(0.2 * n))
    prueba = np.random.RandomState(42).permutation(n)[:n_prueba]
    modelo = ModeloNumpy(pesos, prep)
    error = [abs(modelo.predecir(limpias[i]) - limpias[i]["duracion_horas"]) for i in prueba]
    mae = float(np.mean(error))
    print(f"MAE de prueba con NumPy: {mae:.4f} h | MAE de Colab: {meta['mae_test']:.4f} h | filas de prueba: {n_prueba}")
    assert abs(mae - meta["mae_test"]) < 0.005, "El MAE con NumPy no coincide con el de Colab."
    print("OK: NumPy reproduce el modelo de Colab.")


def main():
    pesos, activaciones = leer_pesos(MODELOS / "modelo_tiempo.keras")
    prep = leer_preprocesador(MODELOS / "preprocesador.joblib")
    prep["activaciones"] = activaciones
    np.savez(MODELOS / "modelo_numpy.npz", **pesos)
    (MODELOS / "preprocesador_numpy.json").write_text(
        json.dumps(prep, ensure_ascii=False, indent=1), encoding="utf-8")
    entradas = sum(len(c["categorias"]) for c in prep["categoricas"]) + len(prep["numericas"])
    print(f"Exportado: {len(pesos) // 2} capas, {entradas} entradas, activaciones {activaciones}")
    verificar(pesos, prep)


if __name__ == "__main__":
    main()
