# CAMPUSPARK
## Sistema de control de estacionamiento universitario

**Asignatura:** Programación II  
**Proyecto:** Integrador 01  
**Lenguaje:** C++20  
**Modalidad:** Aplicación de consola  

---

## 1. Integrantes

- Integrante 1: [Guillermo David Rojas Jimenez]
- Integrante 2: [Linda Antonella Rodriguez Languidey]
- Integrante 3: [Zerriech Asir Antelo Saldaña]
- Integrante 4: [Alejandro Gutierrez Soleto]


## 2. Objetivo del proyecto

CampusPark es un programa de consola diseñado para administrar las plazas de un estacionamiento universitario. Permite conocer qué espacios están libres, ocupados o en mantenimiento; registrar el ingreso y la salida de vehículos; calcular el importe que debe pagar cada vehículo; consultar el historial y obtener resúmenes diarios, analizar estadísticamente las duraciones y estimar la cantidad de salidas del siguiente día.

El sistema fue desarrollado en C++20 utilizando funciones, condicionales, ciclos, búsqueda secuencial, ordenamiento burbuja, arreglos unidimensionales y matrices de tamaño fijo. No utiliza bases de datos ni bibliotecas externas.

## 3. Requisitos y límites del sistema

Al iniciar el programa, el operador configura el estacionamiento indicando:

- Cantidad de pisos: de 2 a 4.
- Cantidad de plazas por piso: de 3 a 10.

El programa trabaja con un máximo de 4 pisos, 10 plazas por piso y 500 registros de salidas. También controla que la cantidad de salidas registradas más los vehículos que siguen estacionados no supere la capacidad prevista para el historial.

Las placas deben tener entre 5 y 8 caracteres alfanuméricos. El sistema las convierte a mayúsculas para evitar duplicados por diferencias entre mayúsculas y minúsculas.

El operador introduce una fecha inicial en formato AAAA-MM-DD y puede avanzar a fechas posteriores durante la misma ejecución. Para cambiar de día no debe quedar ningún vehículo activo; el sistema no admite estadías que crucen la medianoche. El historial conserva la fecha de cada salida. Los datos se mantienen en memoria mientras el programa está abierto y no se guardan automáticamente al cerrarlo.

## 4. Opciones del menú

| Opción | Función | Descripción |
|---|---|---|
| 01 | Visualizar mapa | Muestra las plazas de cada piso y su estado: L (libre), O (ocupada) o M (mantenimiento). También presenta los totales por piso. |
| 02 | Registrar ingreso | Solicita placa, piso, plaza y hora de ingreso. Verifica los datos, que la placa no esté activa y que la plaza esté disponible. |
| 03 | Registrar salida | Busca la placa activa, valida la hora de salida, calcula duración y cobro, guarda el registro y libera la plaza. |
| 04 | Buscar vehículo | Muestra la ubicación y la hora de ingreso de un vehículo que continúa estacionado. |
| 05 | Administrar mantenimiento | Cambia una plaza libre a mantenimiento o una plaza en mantenimiento a libre. No permite modificar una plaza ocupada. |
| 06 | Estado de ocupación | Presenta plazas libres, ocupadas, en mantenimiento, operativas, porcentaje de ocupación y piso más ocupado. |
| 07 | Historial de salidas | Muestra los registros de salidas con placa, ubicación, horas, duración y cobro. |
| 08 | Ranking de cobros | Ordena los cobros de mayor a menor y muestra hasta los cinco importes más altos. |
| 09 | Cierre del día | Calcula la recaudación, cantidad de salidas, duración promedio y piso con más salidas de la fecha seleccionada. |
| 10 | Cambiar día de operación | Permite avanzar a una fecha posterior si no quedan vehículos activos. |
| 11 | Análisis estadístico | Calcula estadística descriptiva, frecuencias, probabilidades empíricas, modelo binomial y aproximación normal. |
| 12 | Predicción de salidas | Aplica regresión lineal a las salidas diarias registradas para estimar el siguiente día. |
| 00 | Terminar | Finaliza el programa. |

## 5. Organización de datos: arreglos y matrices

El programa utiliza las siguientes estructuras de tamaño fijo:

### Matriz de estados

`estado[4][10]` almacena el estado de cada plaza:

- `0`: libre.
- `1`: ocupada.
- `2`: mantenimiento.

Las filas representan los pisos y las columnas representan las plazas de cada piso.

### Matrices de vehículos activos

- `placaActiva[4][10]`: guarda la placa del vehículo ubicado en cada plaza ocupada.
- `entradaMin[4][10]`: guarda la hora de ingreso convertida a minutos desde las 00:00.

Estas matrices mantienen la información relacionada con la ocupación actual. Una plaza ocupada tiene una placa y una hora de ingreso; una plaza libre o en mantenimiento no tiene una placa activa.

### Arreglos paralelos del historial

El historial admite hasta 500 salidas. Cada posición de los arreglos representa un mismo registro:

- `histFecha`: fecha de la salida en formato AAAA-MM-DD.
- `histPlaca`: placa del vehículo.
- `histPiso`: piso donde estuvo estacionado.
- `histPlaza`: número de plaza.
- `histEntrada`: hora de ingreso en minutos.
- `histSalida`: hora de salida en minutos.
- `histDuracion`: duración de la estadía en minutos.
- `histCobro`: importe cobrado en bolivianos.

Se conserva el orden en que se registran las salidas. Los índices internos comienzan en cero, mientras que los pisos y plazas mostrados al operador comienzan en uno.

## 6. Funciones principales

El código está dividido en funciones para separar las validaciones, el manejo de datos y las operaciones del menú. Entre las funciones principales se encuentran:

| Función | Responsabilidad |
|---|---|
| `inicializarDatos()` | Inicializa las matrices, los arreglos y los contadores. |
| `configurarEstacionamiento()` | Solicita las dimensiones del estacionamiento. |
| `placaValida()` | Comprueba que la placa tenga entre 5 y 8 caracteres alfanuméricos. |
| `horaAMinutos()` | Convierte una hora escrita en minutos desde medianoche. |
| `buscarPlaca()` | Realiza una búsqueda secuencial entre las plazas ocupadas. |
| `calcularCobro()` | Calcula el importe según la duración de la estadía. |
| `registrarIngreso()` | Valida y registra un vehículo en una plaza libre. |
| `registrarSalida()` | Registra la salida, calcula el cobro y libera la plaza. |
| `administrarMantenimiento()` | Activa o desactiva el mantenimiento de una plaza desocupada. |
| `estadoOcupacion()` | Calcula los indicadores de ocupación del estacionamiento. |
| `historialSalidas()` | Presenta todos los registros de salidas. |
| `rankingCobros()` | Ordena los cobros mediante el método burbuja y muestra los cinco primeros. |
| `cierreDia()` | Genera el resumen de la fecha seleccionada. |
| `cambiarDia()` | Avanza a una fecha posterior cuando no hay vehículos activos. |
| `analisisEstadistico()` | Calcula media, mediana, moda, mínimo, máximo, varianza, desviación estándar, frecuencias y probabilidades. |
| `prediccionDiaria()` | Estima las salidas del siguiente día mediante regresión lineal. |

Además, se utilizan funciones auxiliares para leer y validar datos, convertir texto a mayúsculas, contar estados por piso y mostrar el menú.

## 7. Reglas de cálculo y validación

### Cálculo de tarifas

La primera hora iniciada cuesta **Bs 5**. Cada hora adicional iniciada cuesta **Bs 3**.

La cantidad de horas cobradas se obtiene mediante:

`horasCobradas = (duracionMin + 59) / 60`

El importe se calcula con:

`cobro = 5 + (horasCobradas - 1) * 3`

Ejemplos:

| Duración | Horas cobradas | Importe |
|---:|---:|---:|
| 30 minutos | 1 | Bs 5 |
| 60 minutos | 1 | Bs 5 |
| 61 minutos | 2 | Bs 8 |
| 121 minutos | 3 | Bs 11 |

### Ocupación

Las plazas operativas se calculan restando las plazas en mantenimiento al total de plazas. El porcentaje de ocupación se obtiene dividiendo las plazas ocupadas entre las plazas operativas y multiplicando por 100. Si no existen plazas operativas, el programa muestra `N/A`.

### Validaciones principales

- Rechaza placas vacías, demasiado cortas, demasiado largas o con caracteres no alfanuméricos.
- No permite registrar dos vehículos activos con la misma placa.
- Verifica que el piso y la plaza estén dentro de los límites configurados.
- No permite ingresar vehículos en plazas ocupadas o en mantenimiento.
- No permite activar mantenimiento en una plaza ocupada.
- Exige que la hora de salida sea posterior a la hora de ingreso.
- Controla los límites de los arreglos del historial.

### Análisis estadístico

El análisis se realiza sobre todas las salidas registradas durante la ejecución, sin limitarse a la fecha seleccionada:

- **Media y mediana:** medidas de tendencia central de la duración.
- **Moda:** duración o duraciones con mayor frecuencia. Si todas aparecen una sola vez, se informa que no existe moda; si hay empate, se muestran todas las modas.
- **Mínimo y máximo:** duraciones extremas observadas.
- **Varianza y desviación estándar poblacionales:** calculadas dividiendo la suma de cuadrados entre el total de registros.
- **Frecuencias:** intervalos de 1-30, 31-60, 61-120, 121-180 y más de 180 minutos.
- **Probabilidad empírica:** proporción de estadías mayores a 60 y 120 minutos.
- **Binomial:** probabilidad de obtener exactamente k vehículos con estadía mayor a 60 minutos, usando n igual al total de salidas y p igual a la proporción observada.
- **Normal:** aproximación de las probabilidades de superar 60 y 120 minutos mediante la media y desviación estándar poblacionales.

### Predicción diaria

La regresión lineal utiliza la cantidad de salidas de cada fecha desde el inicio de operación hasta la fecha actual. Incluye los días sin salidas con frecuencia cero. Se requieren al menos dos días calendario. La estimación es una tendencia orientativa y no una garantía.

## 8. Instrucciones de compilación y ejecución

Se necesita un compilador compatible con C++20, por ejemplo, una versión reciente de **g++**.

1. Guardar el archivo fuente como `CampusPark.cpp`.
2. Abrir una terminal en la carpeta donde se encuentra el archivo.
3. Ejecutar el siguiente comando para compilar:

```bash
g++ -std=c++20 -Wall -Wextra -pedantic CampusPark.cpp -o CampusPark
```

4. Ejecutar el programa:

En Windows:

```bash
CampusPark.exe
```

En Linux:

```bash
./CampusPark
```

5. Al iniciar, introducir la cantidad de pisos y plazas por piso. Después, utilizar las opciones del menú.

Si se utiliza un IDE, se debe configurar el estándar del proyecto en **C++20** y ejecutar el archivo fuente.

## 9. Limitaciones conocidas

- La información se almacena únicamente en memoria. Al cerrar el programa, los registros se pierden.
- El sistema permite operar en varias fechas dentro de una misma ejecución, pero no calcula estadías que continúen después de medianoche.
- No hay persistencia: al cerrar el programa se pierden los registros y fechas cargados. Para conservarlos entre ejecuciones se necesitaría implementar lectura y escritura de archivos.
- El historial tiene una capacidad máxima de 500 salidas.
- La interfaz funciona mediante texto en la consola; no incluye una interfaz gráfica.
- La entrada de hora debe utilizar el formato indicado por el programa. Antes de la entrega se debe comprobar que la validación exija exactamente `HH:MM` (por ejemplo, `08:05`).

## 10. Pruebas

Las pruebas del proyecto se documentan en la carpeta `pruebas/`. Deben incluir el escenario base indicado en la consigna y, como mínimo, diez casos en total, incluyendo al menos cuatro entradas inválidas.

Se recomienda registrar para cada prueba: configuración inicial, datos introducidos, opción ejecutada, resultado esperado y resultado observado. Las capturas o archivos de texto deben permitir comprobar los resultados.

