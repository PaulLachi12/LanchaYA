"""Genera viajes.csv SINTETICO (simulado) para LanchaYa.

Los datos NO son mediciones reales: salen de una formula fisica simple
(distancia / velocidad efectiva + paradas) con ruido aleatorio. Sirven para
armar y probar el pipeline. Cuando el equipo tenga viajes reales registrados,
reemplace viajes.csv por la exportacion real (ver README, paso 1).
"""
import csv, math, random
from pathlib import Path

random.seed(42)
N = 450

PUERTOS = ["Puerto Productores", "Puerto Henry", "Puerto Masusa", "Puerto Bellavista Nanay"]
# destino: (km por rio desde Iquitos, sentido de ida desde Iquitos). Distancias aproximadas.
DESTINOS = {
    "Nauta": (100, "surcada"), "Requena": (190, "surcada"), "Yurimaguas": (750, "surcada"),
    "Pucallpa": (1000, "surcada"), "Contamana": (850, "surcada"),
    "Mazán": (70, "bajada"), "Pebas": (290, "bajada"),
    "Caballococha": (420, "bajada"), "Santa Rosa": (480, "bajada"),
}
PESOS = {"Nauta": 4, "Requena": 4, "Yurimaguas": 5, "Pucallpa": 6, "Contamana": 5,
         "Mazán": 2, "Pebas": 3, "Caballococha": 3, "Santa Rosa": 3}   # mas peso a las rutas largas
VEL = {"rapido": 38, "deslizador": 30, "lancha": 17}          # km/h en aguas quietas
TIPO_PESO = {"rapido": 4, "deslizador": 3, "lancha": 3}
CORRIENTE = {"creciente": 5.0, "vaciante": 3.0}               # km/h


def duracion(dist, tipo, sentido, temp):
    v = VEL[tipo] * (0.95 if temp == "vaciante" else 1.0)     # vaciante: menos calado
    v += CORRIENTE[temp] if sentido == "bajada" else -CORRIENTE[temp]
    paradas = (0.4 + 0.001 * dist) if tipo != "lancha" else (1.0 + 0.003 * dist)
    h = dist / v + paradas
    return h * math.exp(random.gauss(0, 0.08))


filas = []
for _ in range(N):
    dest = random.choices(list(PESOS), weights=list(PESOS.values()))[0]
    dist, ida = DESTINOS[dest]
    tipo = random.choices(list(TIPO_PESO), weights=list(TIPO_PESO.values()))[0]
    temp = random.choice(["creciente", "vaciante"])
    puerto = random.choice(PUERTOS)
    if random.random() < 0.5:          # viaje de ida: Iquitos -> destino
        origen, destino, sentido = puerto, dest, ida
    else:                              # retorno: destino -> Iquitos (sentido contrario)
        origen, destino, sentido = dest, puerto, ("bajada" if ida == "surcada" else "surcada")
    d = dist + random.randint(-5, 5)
    filas.append([origen, destino, tipo, sentido, temp, d, round(duracion(d, tipo, sentido, temp), 2)])

out = Path(__file__).with_name("viajes.csv")
with out.open("w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["origen", "destino", "tipo_embarcacion", "sentido", "temporada", "distancia_km", "duracion_horas"])
    w.writerows(filas)
print(f"{len(filas)} filas -> {out}")
