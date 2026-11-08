# 🚤 LanchaYa Iquitos — Plataforma Full Stack de Salidas Fluviales

Aplicación web Full Stack construida con **Node.js + Express** (Backend API REST) y **React 18 + Vite** (Frontend) para centralizar, consultar, filtrar, registrar, editar y eliminar salidas de transporte fluvial desde los puertos de **Iquitos** (Productores, Henry, Masusa, Bellavista Nanay) hacia destinos de la cuenca amazónica (Nauta, Requena, Yurimaguas, Pucallpa, Santa Rosa, Caballococha, Contamana, Pebas, Mazán).

---

## 👥 Integrantes

- **Alumno(s):** Leo *(Completar apellidos para la entrega)*

---

## 📁 Estructura del Proyecto

```text
lanchaya/
├── backend/
│   ├── src/
│   │   ├── index.js                         # Arranque del servidor Express (puerto 3000)
│   │   ├── routes/salidas.js                # Definición de los 6 endpoints REST
│   │   ├── controllers/salidas.controller.js# Lógica CRUD, filtros y validaciones
│   │   └── data/salidas.json                # Persistencia JSON (12 registros semilla)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                          # Vista principal, estados y modales
│   │   ├── components/
│   │   │   ├── SalidaCard.jsx               # Tarjeta de salida con semáforo de cupos
│   │   │   ├── Filtros.jsx                  # Filtros por destino, fecha, tipo y búsqueda
│   │   │   └── SalidaForm.jsx               # Formulario validado de creación y edición
│   │   ├── services/api.js                  # Cliente Axios para consumo de la API REST
│   │   ├── main.jsx
│   │   └── index.css                        # Diseño responsive mobile-first
│   └── package.json
└── README.md
```

---

## 🚀 Instrucciones de Instalación y Ejecución

### Prerrequisitos
- Tener instalado **Node.js 18 o 20+**.

### 1. Iniciar el Backend (API REST en puerto `3000`)

Abre una terminal y ejecuta:

```bash
cd backend
npm install
npm run dev
```

El servidor quedará corriendo en: **`http://localhost:3000`**

---

### 2. Iniciar el Frontend (React + Vite en puerto `5173`)

Abre una **segunda terminal** y ejecuta:

```bash
cd frontend
npm install
npm run dev
```

Abre en tu navegador: **`http://localhost:5173`**

---

## 🔌 Endpoints de la API REST (Para pruebas en Thunder Client / Postman)

| Método | Ruta | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/salidas` | Lista salidas ordenadas por fecha más próxima. Acepta `?destino=`, `?fecha=`, `?tipo=` y `?busqueda=` | `200 OK` + arreglo |
| `GET` | `/api/salidas/:id` | Obtiene el detalle de una salida por su ID | `200 OK` o `404 Not Found` |
| `POST` | `/api/salidas` | Registra una nueva salida validando los campos | `201 Created` + objeto creado |
| `PUT` | `/api/salidas/:id` | Actualiza una salida existente | `200 OK` o `404 Not Found` |
| `DELETE` | `/api/salidas/:id` | Elimina una salida existente | `204 No Content` o `404 Not Found` |
| `GET` | `/api/destinos` | Devuelve la lista de destinos únicos sin repetir | `200 OK` + arreglo |

### Ejemplo de JSON para `POST http://localhost:3000/api/salidas`

```json
{
  "empresa": "Expreso Amazonas",
  "embarcacion": "Reina del Oriente",
  "tipo": "rapido",
  "destino": "Nauta",
  "puerto": "Puerto Productores",
  "fechaHora": "2026-11-12T07:30",
  "duracionHoras": 2,
  "precio": 25,
  "cupos": 32
}
```

### Reglas de Validación (Backend y Frontend)
- `empresa`, `destino`, `puerto` y `fechaHora` son obligatorios.
- `precio` debe ser un número mayor que `0`.
- `tipo` solo acepta: `lancha`, `rapido`, `deslizador`.
- `fechaHora` no puede estar en el pasado al registrar una salida nueva.
- En caso de error de validación, el backend responde con código **`400 Bad Request`** y un mensaje claro en JSON.

---

## ⭐ Funcionalidades y Retos Opcionales Incluidos (+2 Puntos Extra)

1. **Indicador de cupos disponibles con semáforo de color:**
   - 🟢 **Verde:** Más de 20 cupos disponibles.
   - 🟡 **Amarillo:** Entre 8 y 20 cupos disponibles.
   - 🔴 **Rojo:** Menos de 8 cupos disponibles (`¡Últimos cupos!`).
2. **Búsqueda por texto en tiempo real:** Permite buscar por nombre de `empresa` o nombre de `embarcación` además de los filtros de destino, fecha y tipo.
3. **12 registros semilla realistas** en `backend/src/data/salidas.json` (los 4 base + 8 adicionales de rutas reales de Loreto).
4. **Diseño 100% Responsive Mobile-First:** Pensado para pasajeros que consultan desde el celular en los puertos de Iquitos.

