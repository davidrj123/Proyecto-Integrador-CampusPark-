# API de CampusPark: enlace entre CampusPark.cpp y la página web

## Cómo se conectan
```
Página web (frontend)  ──fetch JSON──▶  api/server.js (Node.js)  ──entrada/salida estándar──▶  CampusPark (C++)
        ▲                                        │                                                   │
        └──────────── JSON con lo que respondió el C++ ◀──────────── texto que imprime el programa ◀──┘
                                                 └─ guarda las operaciones aceptadas en api/data/journal.json
```
- **`CampusPark.cpp` no se modifica.** La API lo ejecuta como proceso y le escribe lo mismo que escribiría un operador
  (opción del menú, placa, piso, plaza, hora…). Lee lo que imprime el programa y lo convierte en JSON.
- **La página no calcula nada:** tarifas, validaciones, ocupación, ranking, estadística y regresión vienen del C++.
  Los mensajes de rechazo que ve el usuario son los textos del programa.
- **Guardado:** el C++ guarda todo en memoria. Cada operación que el C++ acepta se anota en `api/data/journal.json`;
  al reiniciar el servidor, la API repite esas operaciones en un C++ nuevo y recupera el mismo estado.
- La sección **Consola del programa C++** de la página muestra lo que recibió y respondió el programa en cada operación.

## Cómo ejecutarla (Windows, PowerShell, desde la carpeta `CampusPark_Grupo67_Estadistica_Multidia`)
1. Necesitas Node.js y `g++` con soporte C++20 (el mismo del proyecto).
2. `node api/server.js` (la primera vez compila el C++ en `api/bin/`).
3. Abre `http://localhost:3000`. Si abres `frontend/index.html` con Live Server también funciona, con la API activa.
4. Si `g++` no está disponible, compila a mano: `g++ -std=c++20 P1_CampusPark_Grupo67/CampusPark.cpp -o api/bin/CampusPark.exe`.

## Rutas (todas devuelven JSON)
| Método y ruta | Opción del menú C++ |
|---|---|
| `POST /api/configurar` `{pisos, plazas, fecha}` | Configuración inicial y fecha inicial |
| `GET /api/estado` | Mapa (01), ocupación (06), historial (07), cierre (09), estadística (11) y predicción (12) en una sola respuesta |
| `POST /api/ingreso` `{placa, piso, plaza, hora}` | 02 Registrar ingreso |
| `POST /api/salida` `{placa, hora}` | 03 Registrar salida |
| `GET /api/vehiculo/:placa` | 04 Buscar vehículo |
| `POST /api/mantenimiento` `{piso, plaza}` | 05 Administrar mantenimiento |
| `GET /api/ocupacion` · `/api/historial` · `/api/ranking` · `/api/cierre` | 06 · 07 · 08 · 09 |
| `POST /api/dia` `{fecha}` | 10 Cambiar día de operación |
| `GET /api/estadistica?k=N` · `/api/prediccion` | 11 (k para el modelo binomial) · 12 |
| `GET /api/mapa` · `/api/consola` | 01 · bitácora de lo enviado y recibido |
| `POST /api/reiniciar` | Borra `journal.json` y reinicia el programa |

Las operaciones que el C++ rechaza responden `{"ok": false, "mensaje": "..."}` con el texto del programa.

## Límites
- Se atiende un solo proceso C++ y las peticiones se procesan en cola, una por una.
- Los vehículos activos se deducen de los ingresos y salidas que el C++ aceptó (el programa solo permite buscarlos por placa).
- Los datos son de una sola instalación local; no hay usuarios ni autenticación.
