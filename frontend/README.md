# CampusPark — Frontend HTML, CSS y JavaScript

Esta versión mantiene el frontend en tecnologías web básicas. No utiliza React, TypeScript, Vite ni un proceso de compilación.

## Cómo abrir la página en Windows

### Opción recomendada: Visual Studio Code + Live Server

1. Extrae el ZIP en una carpeta fácil de encontrar, por ejemplo `Descargas`.
2. Abre Visual Studio Code.
3. Selecciona **Archivo → Abrir carpeta...**.
4. Abre la carpeta `CampusPark_Grupo67_Estadistica_Multidia`.
5. En el explorador de archivos de VS Code, entra en `frontend`.
6. Abre `index.html`.
7. Si no tienes Live Server, abre **Extensiones** (`Ctrl + Shift + X`), busca `Live Server` e instálala.
8. Haz clic derecho sobre `index.html` y selecciona **Open with Live Server**.
9. Se abrirá la página en el navegador. Para detener el servidor, pulsa `Ctrl + C` en la terminal de VS Code si lo iniciaste desde allí, o cierra el servidor desde la barra inferior de VS Code.

### Opción rápida

También puedes abrir la carpeta `frontend` y hacer doble clic en `index.html`. Para evitar restricciones del navegador con archivos locales, se recomienda Live Server.

## Archivos principales

```text
frontend/
├── index.html       # Estructura de la página
├── css/
│   └── styles.css   # Diseño visual y responsive
├── js/
│   └── app.js       # Navegación, formularios, tablas y gráficos
├── assets/          # Recursos visuales
└── README.md        # Esta guía
```

## Dependencias externas

Los gráficos, iconos y tipografías se cargan desde CDN (Chart.js, Lucide y Google Fonts). Se necesita conexión a Internet para que esos recursos externos aparezcan. La estructura y los estilos locales están dentro de esta carpeta.

## Estado técnico

- La página se conecta a `CampusPark.cpp` mediante la API de la carpeta `api/` (ver `api/README.md`). Los datos que muestra los calcula el programa C++.
- Para usarla: `node api/server.js` y abrir `http://localhost:3000`. Sin la API la página no tiene datos.
- La página ya no muestra la barra de progreso superior.
- La fecha del encabezado se obtiene del reloj local del equipo.
- Los archivos C++ y las pruebas originales se conservan sin modificación.
