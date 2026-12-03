# Casos de prueba - CampusPark

Se incluyen 14 casos, incluido el escenario base, más de cuatro entradas inválidas y pruebas de operación en varias fechas.
Ejecutar cada caso desde una ejecucion nueva del programa. Copiar la entrada indicada y comparar la salida con el resultado esperado.
Completar el resultado observado y marcar si la prueba fue aprobada.

| N.º | Caso | Tipo |
|---:|---|---|
| 01 | 01 escenario base | Escenario base |
| 02 | 02 placa corta | Entrada invalida |
| 03 | 03 placa larga | Entrada invalida |
| 04 | 04 placa caracter especial | Entrada invalida |
| 05 | 05 piso fuera rango | Entrada invalida |
| 06 | 06 hora formato invalido | Entrada invalida |
| 07 | 07 hora fuera rango | Entrada invalida |
| 08 | 08 hora minutos invalidos | Entrada invalida |
| 09 | 09 placa duplicada | Regla funcional |
| 10 | 10 plaza en mantenimiento | Regla funcional |
| 11 | 11 salida no posterior | Regla funcional |
| 12 | 12 mantenimiento ocupada | Regla funcional |
| 13 | 13 varios dias y prediccion | Estadística y fechas |
| 14 | 14 cambio de dia con vehiculo activo | Regla funcional |

## Archivos individuales

- `01_escenario_base.txt`: Escenario base de la consigna: dos ingresos, duplicado, plaza ocupada, dos salidas, mantenimiento, ocupacion, ranking y cierre.
- `02_placa_corta.txt`: Rechazar una placa con menos de 5 caracteres.
- `03_placa_larga.txt`: Rechazar una placa con mas de 8 caracteres.
- `04_placa_caracter_especial.txt`: Rechazar placa con simbolos.
- `05_piso_fuera_rango.txt`: Rechazar un piso que no existe.
- `06_hora_formato_invalido.txt`: Rechazar hora en formato H:MM; se exige HH:MM.
- `07_hora_fuera_rango.txt`: Rechazar una hora con hora mayor a 23.
- `08_hora_minutos_invalidos.txt`: Rechazar minutos mayores a 59.
- `09_placa_duplicada.txt`: Rechazar una placa que ya esta estacionada, incluso si cambia mayusculas/minusculas.
- `10_plaza_en_mantenimiento.txt`: No permitir ingreso a una plaza en mantenimiento.
- `11_salida_no_posterior.txt`: Rechazar salida igual a la hora de ingreso.
- `12_mantenimiento_ocupada.txt`: No permitir activar mantenimiento en una plaza ocupada.
- `13_varios_dias_prediccion.txt`: Registrar salidas en dos fechas, revisar el historial y ejecutar la predicción.
- `14_cambio_dia_con_activo.txt`: Impedir el cambio de fecha mientras exista un vehículo estacionado.