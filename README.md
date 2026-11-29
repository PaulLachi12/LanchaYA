# LanchaYa Iquitos — Sistema de Programación y Reserva Fluvial

Aplicación web Full Stack desarrollada con Node.js 20 y Express 4 en el backend, y React 18 con Vite en el frontend. El sistema centraliza la programación de salidas fluviales, el directorio de empresas operadoras y la reserva de cupos desde los puertos de Iquitos (Productores, Henry, Masusa y Bellavista Nanay) hacia los principales puertos de la cuenca amazónica (Nauta, Requena, Yurimaguas, Pucallpa, Santa Rosa, Caballococha, Contamana, Pebas y Mazán).

---

## Integrantes

- **Autor:** Paul Brad Lachi Arroyo

---

## Estructura del Proyecto

```text
lanchaya/
├── backend/
│   ├── src/
│   │   ├── index.js                           # Arranque del servidor Express (puerto 3000), logger y manejo de errores
│   │   ├── validators.js                      # Validaciones de esquema (Salidas, Empresas, Reservas y Estados)
│   │   ├── utils/storage.js                   # Persistencia en archivos JSON configurable mediante DATA_PATH
│   │   ├── routes/
│   │   │   ├── salidas.js                     # Endpoints de salidas, estados, destinos y estadísticas
│   │   │   ├── empresas.js                    # Endpoints CRUD de empresas fluviales
│   │   │   └── reservas.js                    # Endpoints de consulta por código y cancelación de reservas
│   │   ├── controllers/
│   │   │   ├── salidas.controller.js          # Controlador de salidas, filtros, ordenamiento, paginación y métricas
│   │   │   ├── empresas.controller.js         # Controlador de empresas con validación HTTP 409 de salidas futuras
│   │   │   └── reservas.controller.js         # Controlador de reservas con código corto LY-XXXXX y devolución de cupos
│   │   └── data/
│   │       ├── salidas.json                   # Datos semilla de salidas programadas
│   │       ├── empresas.json                  # Datos semilla de empresas fluviales con RUC de 11 dígitos
│   │       └── reservas.json                  # Datos semilla de reservas activas
│   ├── .env                                   # Variables de entorno (PORT=3000, DATA_PATH)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                            # Contenedor principal, navegación, paginación, tema y persistencia local
│   │   ├── components/
│   │   │   ├── SalidaCard.jsx                 # Ficha de salida con indicador de estado, ocupación y acciones
│   │   │   ├── Filtros.jsx                    # Barra de filtrado por destino, fecha, precio, orden y rango horario
│   │   │   ├── SalidaForm.jsx                 # Formulario modal validado con selección de empresa operadora
│   │   │   ├── SalidaDetalle.jsx              # Vista detallada de salida, cuenta regresiva, enlace WhatsApp y reserva
│   │   │   ├── EmpresasView.jsx               # Directorio y gestión de empresas fluviales
│   │   │   ├── ReservaConsulta.jsx            # Módulo de consulta y anulación de reservas por código
│   │   │   └── PanelEstadisticas.jsx          # Panel de indicadores operativos y gráficos comparativos
│   │   ├── services/api.js                    # Cliente HTTP Axios conectado a VITE_API_URL
│   │   └── index.css                          # Sistema de diseño tipográfico, adaptable y con soporte de modo oscuro
│   ├── .env                                   # Configuración de entorno (VITE_API_URL=http://localhost:3000/api)
│   └── package.json
├── thunder-collection_LanchaYa.json           # Colección exportada para pruebas en Thunder Client / Postman
└── README.md
```

---

## Instrucciones de Instalación y Ejecución

### Requisitos previos
- Node.js 18 o 20+ instalado en el sistema.

### 1. Ejecución del Backend (API REST en el puerto `3000`)

En una terminal, ejecutar los siguientes comandos:

```bash
cd backend
npm install
npm run dev
```

El servidor quedará disponible en `http://localhost:3000`.

### 2. Ejecución del Frontend (Aplicación React en el puerto `5173`)

En una segunda terminal, ejecutar los siguientes comandos:

```bash
cd frontend
npm install
npm run dev
```

La interfaz web estará disponible en `http://localhost:5173`.

---

## Especificación de la API REST

### 1. Salidas y Destinos
| Método | Ruta | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/salidas` | Lista las salidas registradas. Admite los parámetros `?destino=`, `?fecha=`, `?tipo=`, `?q=`, `?precioMin=`, `?precioMax=`, `?orden=fecha\|precio\|duracion&dir=asc\|desc`, `?rango=hoy\|48h` y `?page=1&limit=6` | `200 OK` |
| `GET` | `/api/salidas/:id` | Obtiene el detalle de una salida por su identificador | `200 OK` / `404 Not Found` |
| `POST` | `/api/salidas` | Registra una nueva salida verificando campos obligatorios y fecha futura | `201 Created` / `400 Bad Request` |
| `PUT` | `/api/salidas/:id` | Actualiza los datos de una salida existente | `200 OK` / `400` / `404` |
| `PATCH` | `/api/salidas/:id/estado` | Actualiza el estado operativo (`programada`, `abordando`, `zarpó`, `cancelada`) | `200 OK` / `400` / `404` |
| `DELETE` | `/api/salidas/:id` | Elimina una salida del registro | `204 No Content` / `404` |
| `GET` | `/api/destinos` | Devuelve el listado alfabético de destinos sin duplicados | `200 OK` |

### 2. Empresas Fluviales
| Método | Ruta | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/empresas` | Lista las empresas operadoras con el total de salidas asociadas | `200 OK` |
| `POST` | `/api/empresas` | Registra una empresa validando razón social, RUC de 11 dígitos, teléfono y puerto base | `201 Created` / `400` |
| `PUT` | `/api/empresas/:id` | Actualiza la información de una empresa | `200 OK` / `400` / `404` |
| `DELETE` | `/api/empresas/:id` | Elimina una empresa. Devuelve `409 Conflict` si mantiene salidas futuras programadas | `204` / `404` / `409 Conflict` |
| `GET` | `/api/empresas/:id/salidas` | Lista todas las salidas asociadas a una empresa | `200 OK` / `404` |

### 3. Reservas de Cupos y Estadísticas
| Método | Ruta | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/salidas/:id/reservas` | Registra una reserva (nombre, DNI de 8 dígitos, teléfono y cantidad). Descuenta los cupos disponibles y emite un código único (`LY-4F7K2`). Devuelve `409 Conflict` si no hay cupos suficientes o si la salida no admite reservas | `201 Created` / `400` / `409 Conflict` |
| `GET` | `/api/salidas/:id/reservas` | Lista los pasajeros con reserva en una salida | `200 OK` |
| `GET` | `/api/reservas/:codigo` | Consulta el detalle de una reserva mediante su código corto | `200 OK` / `404` |
| `DELETE` | `/api/reservas/:id` | Anula una reserva y restituye los cupos a la salida correspondiente | `204 No Content` / `404` |
| `GET` | `/api/estadisticas` | Devuelve totales por destino, por tipo de embarcación, cupos reservados y tarifa promedio por ruta | `200 OK` |

---

## Alcance Técnico Implementado

1. **Gestión de empresas fluviales:** Operaciones CRUD completas, validación estricta de RUC (11 dígitos), restricción de integridad referencial (`409 Conflict`) ante salidas futuras y vinculación mediante selector en el formulario de salidas.
2. **Sistema de reservas sin pago:** Control de inventario de cupos en tiempo real, generación de localizador alfanumérico (`LY-XXXXX`), consulta pública por código y restitución automática de plazas tras cancelación.
3. **Control de estados operativos:** Transiciones de estado (`programada`, `abordando`, `zarpó`, `cancelada`) mediante peticiones `PATCH`, bloqueando reservas en embarcaciones que ya zarparon o fueron canceladas.
4. **Búsqueda, filtrado, ordenamiento y paginación:** Búsqueda textual (`?q=`), filtrado por intervalo de tarifa (`?precioMin=&precioMax=`), ordenamiento multicriterio (`?orden=&dir=`), filtros rápidos por ventana de tiempo (salidas del día y próximas 48 horas) y paginación de resultados (`?page=1&limit=6`).
5. **Ficha de detalle y experiencia de uso:** Temporizador de cuenta regresiva hacia la hora de zarpe, indicador porcentual de ocupación, enlace directo para compartir itinerario por WhatsApp, notificaciones de estado, persistencia de preferencias en `localStorage` y tema oscuro.
6. **Arquitectura de backend:** Separación modular de rutas, controladores y validadores (`validators.js`), registro de actividad HTTP con tiempos de respuesta, estructura de error estandarizada `{ "error": true, "mensaje": "..." }`, configuración por variables de entorno y colección de pruebas adjunta en el repositorio.

---

## T07 · Predicción del tiempo de viaje (ML + Django REST + React)

Servicio aparte que estima cuántas horas dura un viaje fluvial. La API Node/Express sigue atendiendo el CRUD.

```text
lanchaya/
├── ml/
│   ├── generar_dataset.py                     # genera viajes.csv SINTÉTICO (semilla fija)
│   ├── viajes.csv                             # 450 viajes (más rutas largas)
│   ├── S10_T07_Entrenamiento_LanchaYa.ipynb   # cuaderno de Colab (entrena y exporta lanchaya-artefactos.zip)
│   ├── exportar.sql                           # consulta de referencia para exportar viajes reales desde MySQL
│   ├── solicitud_datos_apn.md                 # modelo de solicitud de registros históricos reales
│   └── artefactos_previos/                    # modelo de una corrida anterior (no compatible con la API actual)
├── lanchaya-ml/                               # API Django (POST /api/predecir/, GET /api/modelo/)
│   └── prediccion/modelos/                    # aquí van .keras, .joblib y metadata.json
└── frontend/src/pages/EstimarTiempo.jsx       # página «Estimar tiempo» (pestaña del menú)
```

### Entrenar y levantar la API (Python 3.12)
1. En Google Colab, abrir `ml/S10_T07_Entrenamiento_LanchaYa.ipynb`, subir `ml/viajes.csv`, ejecutar todo y descargar `lanchaya-artefactos.zip`.
2. Descomprimirlo: copiar `modelo_tiempo.keras`, `preprocesador.joblib` y `metadata.json` en `lanchaya-ml/prediccion/modelos/`, y usar su `requirements.txt` (versiones exactas de Colab) en `lanchaya-ml/`.
3. ```bash
   cd lanchaya-ml
   py -3.12 -m venv .venv && .venv\Scripts\activate
   pip install -r requirements.txt
   python manage.py runserver 8000
   ```
4. En `frontend/.env` agregar `VITE_ML_URL=http://localhost:8000`.

Comportamiento de la API: valida la entrada (`400` con el detalle del campo), rechaza rutas que no estaban en el entrenamiento (`400`) y, si el modelo aún no está instalado, responde una estimación referencial por velocidad supuesta (`metodo: "referencial"`); `GET /api/modelo/` responde `503`.

### Instalar sin buen internet (TensorFlow pesa ~350 MB)
`pip` no retoma una descarga cortada. Descarga los paquetes con `pip download` (o con `curl -C -`, que sí retoma) y en otra red o con datos del celular:
```powershell
cd lanchaya-ml
py -3.12 -m pip download -r requirements.txt -d ruedas --only-binary=:all: --platform win_amd64 --python-version 3.12
```
Copia la carpeta `ruedas/` en un USB y en la laptop sin internet instala con:
```powershell
.venv\Scripts\python -m pip install --no-index --find-links ruedas -r requirements.txt
```

### Modo ligero: la API sin TensorFlow (solo NumPy)
Si no se puede instalar TensorFlow, Django calcula las mismas predicciones con NumPy. `ml/exportar_numpy.py` lee los pesos del `modelo_tiempo.keras` (un zip con un HDF5) y los parámetros del `preprocesador.joblib`, y escribe `modelo_numpy.npz` y `preprocesador_numpy.json` en `lanchaya-ml/prediccion/modelos/`. Después recalcula el MAE de prueba con NumPy y lo compara con el de Colab: si no coincide, falla (hoy ambos dan 2,1781 h).
```powershell
pip install numpy h5py joblib            # en cualquier Python, no hace falta TensorFlow
python ml/exportar_numpy.py              # repetir cada vez que se reentrene en Colab
cd lanchaya-ml
.venv\Scripts\python -m pip install -r requirements-ligero.txt
.venv\Scripts\python manage.py runserver 8000
```
`prediccion/ml.py` usa Keras si está instalado (lo que pide el documento) y, si no, NumPy. Si faltan los dos, responde la estimación referencial. Hay que reexportar los archivos NumPy después de cada reentrenamiento.

### Resultados del modelo (entrenado en Colab con viajes.csv sintético)
| MAE del modelo (h) | MAE base (h) | Filas |
|---|---|---|
| 2,18 | 13,52 | 450 (90 en prueba) |

### Origen de los datos
`viajes.csv` es **sintético**: se simula con distancia ÷ velocidad efectiva (según tipo de embarcación, sentido y temporada) más paradas y ruido. No son viajes medidos. Reemplazar por viajes reales cuando se registren (columnas: `origen,destino,tipo_embarcacion,sentido,temporada,distancia_km,duracion_horas`; ver `ml/exportar.sql`).

## T08 · Clasificador de embarcaciones (Teachable Machine + React + Android)

El usuario sube una foto y recibe una respuesta como «Rápido · 92 %». La clasificación ocurre en el propio dispositivo (TensorFlow.js en la web, LiteRT en Android): la foto nunca se envía a un servidor. A Django solo viaja la clase y la confianza, y queda en un historial.

```
lanchaya-ml/vision/                         app Django del historial (modelo, serializer, ViewSet, admin)
frontend/src/pages/ClasificarFoto.jsx       página «Clasificar foto» (pestaña en el menú)
frontend/public/modelo-embarcaciones/       zip de TensorFlow.js: model.json, metadata.json, weights.bin
ml/teachable-machine/                       capturas de precisión por clase y matriz de confusión
android/app/src/main/assets/                model_unquant.tflite y labels.txt
```

### API del historial
`GET /api/clasificaciones/` lista y `POST /api/clasificaciones/` registra. Solo acepta esos dos métodos.

```
POST http://localhost:8000/api/clasificaciones/
{ "tipo": "rapido", "confianza": 0.92, "origen": "web" }
```
- `tipo`: `lancha`, `rapido`, `ferry` u `otro` (sin tildes y en minúsculas).
- `confianza`: número entre 0 y 1; fuera de rango responde `400`.
- `origen`: `web` o `android`.

El historial también se revisa en `/admin` (`python manage.py createsuperuser`).

```powershell
cd lanchaya-ml
.venv\Scripts\activate
python manage.py migrate
python manage.py runserver 0.0.0.0:8000   # 0.0.0.0 solo si pruebas con un celular físico
```
`10.0.2.2` ya está en `ALLOWED_HOSTS` para el emulador de Android.

### Cómo se arma y se entrena el modelo
1. Fotos propias (nada de internet), 60 o más por clase: `lancha`, `rapido`, `ferry`, `otro`. Se apartan 10 por clase que no se suben, para medir la precisión real.
2. Teachable Machine → Image Project → Standard image model, con 50 épocas, batch size 16 y learning rate 0.001.
3. Exportar **TensorFlow.js** y descomprimir en `frontend/public/modelo-embarcaciones/`.
4. Exportar **TensorFlow Lite → Floating point** y copiar `model_unquant.tflite` y `labels.txt` a `android/app/src/main/assets/`.
5. Guardar el proyecto en Drive.

Enlace al proyecto de Teachable Machine: _por completar_

### Precisión en las 40 fotos de prueba
_Por completar con el modelo entrenado._

| Clase | Fotos de prueba | Aciertos |
|---|---|---|
| lancha | 10 | _por completar_ |
| rapido | 10 | _por completar_ |
| ferry | 10 | _por completar_ |
| otro | 10 | _por completar_ |

## Declaración de uso de IA
- Herramienta(s): 
- Para qué la usamos (pasos concretos): 
- Qué parte del código o del texto vino de la IA: 
- Cómo verificamos que funcionaba: 
- Qué cambiamos de lo que propuso: 
- ¿La IA nos ayudó a elegir o etiquetar fotos? Sí o no, y cómo: 
