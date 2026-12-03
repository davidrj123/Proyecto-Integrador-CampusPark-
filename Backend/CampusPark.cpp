// =====================================================================
// CampusPark - Sistema de control de estacionamiento universitario
// Programacion II - Proyecto Integrador 01 - C++20 (consola)
//
// Solo arreglos/matrices de tamano fijo (sin vector, map, clases, etc.)
//
// INVARIANTES:
//  - estado[f][c] == OCUPADA      => placaActiva[f][c] != "" y entradaMin[f][c] valido
//  - estado[f][c] == LIBRE o MANT => placaActiva[f][c] == "" (sin vehiculo activo)
//  - nActivos  == cantidad de celdas OCUPADA dentro de las dimensiones activas
//  - nSalidas  == cantidad de registros validos en los arreglos hist*
//  - Los indices internos son base 0; los visibles (piso/plaza) son base 1.
// =====================================================================
#include <bits/stdc++.h>

using namespace std;

// ----------------------------- Constantes ----------------------------
const int MAX_PISOS  = 4;
const int MAX_PLAZAS = 10;
const int MAX_HIST   = 500;

const int LIBRE         = 0;
const int OCUPADA       = 1;
const int MANTENIMIENTO = 2;

const int TARIFA_PRIMERA_HORA = 5;  // Bs
const int TARIFA_HORA_EXTRA   = 3;  // Bs

// ----------------------------- Datos globales ------------------------
int    estado[MAX_PISOS][MAX_PLAZAS];
string placaActiva[MAX_PISOS][MAX_PLAZAS];
int    entradaMin[MAX_PISOS][MAX_PLAZAS];

// Historial de salidas (arreglos paralelos, orden de registro conservado)
string histFecha[MAX_HIST];   // fecha de la salida (AAAA-MM-DD)
string histPlaca[MAX_HIST];
int    histPiso[MAX_HIST];      // visible (base 1)
int    histPlaza[MAX_HIST];     // visible (base 1)
int    histEntrada[MAX_HIST];   // minutos desde 00:00
int    histSalida[MAX_HIST];    // minutos desde 00:00
int    histDuracion[MAX_HIST];  // minutos
int    histCobro[MAX_HIST];     // Bs

int pisosActivos = 0;
int plazasActivas = 0;
int nSalidas = 0;
int nActivos = 0;
string fechaActual = "";
string fechaInicioSistema = "";

// ============================ UTILIDADES DE TEXTO ====================

// Lee una linea; si se acaba la entrada (EOF) termina el programa sin error.
string leerLinea(const string& prompt) {
    string s;
    cout << prompt;
    if (!getline(cin, s)) {
        cout << "\nFin de la entrada. Saliendo del programa.\n";
        exit(0);
    }
    return s;
}

string recortar(const string& s) {
    size_t a = s.find_first_not_of(" \t\r\n");
    if (a == string::npos) return "";
    size_t b = s.find_last_not_of(" \t\r\n");
    return s.substr(a, b - a + 1);
}

string aMayusculas(string s) {
    for (size_t i = 0; i < s.size(); i++) {
        if (s[i] >= 'a' && s[i] <= 'z') s[i] = static_cast<char>(s[i] - 'a' + 'A');
    }
    return s;
}

// Convierte texto formado solo por digitos (max 9) a entero.
bool parsearEntero(const string& t, int& valor) {
    if (t.empty() || t.size() > 9) return false;
    int r = 0;
    for (size_t i = 0; i < t.size(); i++) {
        if (t[i] < '0' || t[i] > '9') return false;
        r = r * 10 + (t[i] - '0');
    }
    valor = r;
    return true;
}

// Repite hasta obtener un entero dentro de [minimo, maximo].
int leerEnteroEnRango(const string& prompt, int minimo, int maximo) {
    while (true) {
        string t = recortar(leerLinea(prompt));
        int v = 0;
        if (parsearEntero(t, v) && v >= minimo && v <= maximo) return v;
        cout << "  Valor invalido. Ingrese un numero entre " << minimo
             << " y " << maximo << ".\n";
    }
}

// ============================ VALIDACIONES ===========================

bool esAlfanumerico(char c) {
    return (c >= '0' && c <= '9') || (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
}

// Placa: 5 a 8 caracteres alfanumericos.
bool placaValida(const string& p) {
    if (p.size() < 5 || p.size() > 8) return false;
    for (size_t i = 0; i < p.size(); i++) {
        if (!esAlfanumerico(p[i])) return false;
    }
    return true;
}

// Piso y plaza visibles (base 1) dentro de las dimensiones activas.
bool posicionValida(int piso, int plaza) {
    return piso >= 1 && piso <= pisosActivos && plaza >= 1 && plaza <= plazasActivas;
}

// Regla de capacidad del historial: salidas + activos no puede llegar a 500.
bool hayCapacidad() {
    return (nSalidas + nActivos) < MAX_HIST;
}

// ======================= CONVERSION DE HORAS =========================

// "HH:MM" (H:MM tambien) -> minutos desde medianoche. false si es invalida.
bool horaAMinutos(const string& t, int& minutos) {
    size_t pos = t.find(':');
    if (pos == string::npos || (pos != 1 && pos != 2)) return false;
    if (t.size() != pos + 3) return false;  // minutos con exactamente 2 digitos
    int hh = 0, mm = 0;
    if (!parsearEntero(t.substr(0, pos), hh)) return false;
    if (!parsearEntero(t.substr(pos + 1), mm)) return false;
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return false;
    minutos = hh * 60 + mm;
    return true;
}

string dosDigitos(int n) {
    return (n < 10 ? "0" : "") + to_string(n);
}

string minutosAHora(int minutos) {
    return dosDigitos(minutos / 60) + ":" + dosDigitos(minutos % 60);
}

// Pide una hora HH:MM; devuelve false (con mensaje) si no es valida.
bool leerHora(const string& prompt, int& minutos) {
    string t = recortar(leerLinea(prompt));
    if (!horaAMinutos(t, minutos)) {
        cout << "  Horario invalido. Use formato HH:MM entre 00:00 y 23:59.\n";
        return false;
    }
    return true;
}

// ============================ MANEJO DE FECHAS =======================

bool esBisiesto(int anio) {
    return (anio % 400 == 0) || (anio % 4 == 0 && anio % 100 != 0);
}

bool fechaValida(const string& fecha) {
    if (fecha.size() != 10 || fecha[4] != '-' || fecha[7] != '-') return false;
    int anio = 0, mes = 0, dia = 0;
    if (!parsearEntero(fecha.substr(0, 4), anio) ||
        !parsearEntero(fecha.substr(5, 2), mes) ||
        !parsearEntero(fecha.substr(8, 2), dia)) return false;
    if (anio < 2000 || anio > 2099 || mes < 1 || mes > 12) return false;
    int diasMes[12] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    if (mes == 2 && esBisiesto(anio)) diasMes[1] = 29;
    return dia >= 1 && dia <= diasMes[mes - 1];
}

// Numero de dias desde una referencia fija; permite comparar fechas ISO.
int fechaADias(const string& fecha) {
    int anio = stoi(fecha.substr(0, 4));
    int mes = stoi(fecha.substr(5, 2));
    int dia = stoi(fecha.substr(8, 2));
    int aniosPrevios = anio - 1;
    int total = 365 * aniosPrevios + aniosPrevios / 4 - aniosPrevios / 100 + aniosPrevios / 400;
    int diasMes[12] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    if (esBisiesto(anio)) diasMes[1] = 29;
    for (int i = 0; i < mes - 1; i++) total += diasMes[i];
    return total + dia;
}

string leerFecha(const string& prompt) {
    while (true) {
        string fecha = recortar(leerLinea(prompt));
        if (fechaValida(fecha)) return fecha;
        cout << "  Fecha invalida. Use AAAA-MM-DD (entre 2000 y 2099).\n";
    }
}

// ============================ LOGICA CENTRAL =========================

// Unica funcion de tarifa del programa.
int calcularCobro(int duracionMin) {
    int horas = (duracionMin + 59) / 60;  // division entera: horas iniciadas
    if (horas < 1) horas = 1;
    return TARIFA_PRIMERA_HORA + (horas - 1) * TARIFA_HORA_EXTRA;
}

// Unica busqueda de placa (secuencial) sobre las celdas ocupadas.
// 'placa' ya debe venir en mayusculas. Devuelve indices base 0.
bool buscarPlaca(const string& placa, int& piso, int& plaza) {
    for (int f = 0; f < pisosActivos; f++) {
        for (int c = 0; c < plazasActivas; c++) {
            if (estado[f][c] == OCUPADA && placaActiva[f][c] == placa) {
                piso = f;
                plaza = c;
                return true;
            }
        }
    }
    return false;
}

char letraEstado(int e) {
    if (e == LIBRE) return 'L';
    if (e == OCUPADA) return 'O';
    return 'M';
}

// Cuenta celdas de un piso (base 0) con determinado estado.
int contarEnPiso(int piso, int tipo) {
    int n = 0;
    for (int c = 0; c < plazasActivas; c++) {
        if (estado[piso][c] == tipo) n++;
    }
    return n;
}

// ============================ INICIALIZACION =========================

void inicializarDatos() {
    for (int f = 0; f < MAX_PISOS; f++) {
        for (int c = 0; c < MAX_PLAZAS; c++) {
            estado[f][c] = LIBRE;
            placaActiva[f][c] = "";
            entradaMin[f][c] = 0;
        }
    }
    for (int i = 0; i < MAX_HIST; i++) {
        histFecha[i] = "";
        histPlaca[i] = "";
        histPiso[i] = histPlaza[i] = 0;
        histEntrada[i] = histSalida[i] = histDuracion[i] = histCobro[i] = 0;
    }
    nSalidas = 0;
    nActivos = 0;
}

void configurarEstacionamiento() {
    cout << "=== CONFIGURACION INICIAL ===\n";
    pisosActivos  = leerEnteroEnRango("Cantidad de pisos (2-4): ", 2, 4);
    plazasActivas = leerEnteroEnRango("Plazas activas por piso (3-10): ", 3, 10);
}

// ============================ OPCIONES DEL MENU ======================

// 01 - Mapa
void imprimirMapa() {
    cout << "\n=== MAPA DEL ESTACIONAMIENTO ===\n";
    cout << "Leyenda: L = libre | O = ocupada | M = mantenimiento\n";
    for (int f = 0; f < pisosActivos; f++) {
        cout << "\nPiso " << (f + 1) << "\n   Plaza: ";
        for (int c = 0; c < plazasActivas; c++) cout << setw(3) << (c + 1);
        cout << "\n   Estado:";
        for (int c = 0; c < plazasActivas; c++) cout << setw(3) << letraEstado(estado[f][c]);
        cout << "\n   Totales -> Libres: " << contarEnPiso(f, LIBRE)
             << " | Ocupadas: " << contarEnPiso(f, OCUPADA)
             << " | Mantenimiento: " << contarEnPiso(f, MANTENIMIENTO) << "\n";
    }
}

// 02 - Ingreso
void registrarIngreso() {
    cout << "\n=== REGISTRAR INGRESO ===\n";
    if (!hayCapacidad()) {
        cout << "  Rechazado: se alcanzo el limite de " << MAX_HIST
             << " registros (salidas + vehiculos activos).\n";
        return;
    }

    string placa = aMayusculas(recortar(leerLinea("Placa (5-8 alfanumericos): ")));
    if (!placaValida(placa)) {
        cout << "  Rechazado: placa invalida (5 a 8 caracteres alfanumericos, no vacia).\n";
        return;
    }

    int piso = 0, plaza = 0, hora = 0;
    if (!parsearEntero(recortar(leerLinea("Piso: ")), piso) ||
        !parsearEntero(recortar(leerLinea("Plaza: ")), plaza) ||
        !posicionValida(piso, plaza)) {
        cout << "  Rechazado: piso o plaza fuera de rango (pisos 1-" << pisosActivos
             << ", plazas 1-" << plazasActivas << ").\n";
        return;
    }
    if (!leerHora("Hora de ingreso (HH:MM): ", hora)) {
        cout << "  Rechazado: ingreso no registrado.\n";
        return;
    }

    int f = 0, c = 0;
    if (buscarPlaca(placa, f, c)) {
        cout << "  Rechazado: la placa " << placa << " ya esta activa en piso "
             << (f + 1) << ", plaza " << (c + 1) << ".\n";
        return;
    }

    int pf = piso - 1, pc = plaza - 1;
    if (estado[pf][pc] == OCUPADA) {
        cout << "  Rechazado: la plaza (" << piso << "," << plaza << ") esta ocupada.\n";
        return;
    }
    if (estado[pf][pc] == MANTENIMIENTO) {
        cout << "  Rechazado: la plaza (" << piso << "," << plaza << ") esta en mantenimiento.\n";
        return;
    }

    estado[pf][pc] = OCUPADA;
    placaActiva[pf][pc] = placa;
    entradaMin[pf][pc] = hora;
    nActivos++;
    cout << "  Ingreso aceptado: " << placa << " en piso " << piso << ", plaza " << plaza
         << " a las " << minutosAHora(hora) << ".\n";
}

// 03 - Salida
void registrarSalida() {
    cout << "\n=== REGISTRAR SALIDA ===\n";
    if (nSalidas >= MAX_HIST) {
        cout << "  Error: el historial esta lleno.\n";
        return;
    }

    string placa = aMayusculas(recortar(leerLinea("Placa: ")));
    int f = 0, c = 0;
    if (!buscarPlaca(placa, f, c)) {
        cout << "  Rechazado: no existe un vehiculo activo con esa placa.\n";
        return;
    }

    int horaSalida = 0;
    if (!leerHora("Hora de salida (HH:MM): ", horaSalida)) {
        cout << "  Rechazado: salida no registrada.\n";
        return;
    }
    if (horaSalida <= entradaMin[f][c]) {
        cout << "  Rechazado: la salida (" << minutosAHora(horaSalida)
             << ") debe ser posterior al ingreso (" << minutosAHora(entradaMin[f][c]) << ").\n";
        return;
    }

    int duracion = horaSalida - entradaMin[f][c];
    int cobro = calcularCobro(duracion);
    int horasCobradas = (duracion + 59) / 60;

    // 1) historial, 2) liberar plaza, 3) contadores
    histFecha[nSalidas]    = fechaActual;
    histPlaca[nSalidas]    = placa;
    histPiso[nSalidas]     = f + 1;
    histPlaza[nSalidas]    = c + 1;
    histEntrada[nSalidas]  = entradaMin[f][c];
    histSalida[nSalidas]   = horaSalida;
    histDuracion[nSalidas] = duracion;
    histCobro[nSalidas]    = cobro;
    nSalidas++;

    estado[f][c] = LIBRE;
    placaActiva[f][c] = "";
    entradaMin[f][c] = 0;
    nActivos--;

    cout << "  Salida registrada: " << placa << " (piso " << (f + 1) << ", plaza " << (c + 1) << ")\n"
         << "  Duracion: " << duracion << " min | Horas cobradas: " << horasCobradas
         << " | Total: Bs " << cobro << "\n";
}

// 04 - Buscar vehiculo
void buscarVehiculo() {
    cout << "\n=== BUSCAR VEHICULO ===\n";
    string placa = aMayusculas(recortar(leerLinea("Placa: ")));
    int f = 0, c = 0;
    if (buscarPlaca(placa, f, c)) {
        cout << "  " << placa << " esta en piso " << (f + 1) << ", plaza " << (c + 1)
             << ", ingreso a las " << minutosAHora(entradaMin[f][c]) << ".\n";
    } else {
        cout << "  No existe un vehiculo activo con la placa indicada.\n";
    }
}

// 05 - Mantenimiento
void administrarMantenimiento() {
    cout << "\n=== ADMINISTRAR MANTENIMIENTO ===\n";
    int piso = 0, plaza = 0;
    if (!parsearEntero(recortar(leerLinea("Piso: ")), piso) ||
        !parsearEntero(recortar(leerLinea("Plaza: ")), plaza) ||
        !posicionValida(piso, plaza)) {
        cout << "  Rechazado: piso o plaza fuera de rango.\n";
        return;
    }
    int f = piso - 1, c = plaza - 1;
    if (estado[f][c] == OCUPADA) {
        cout << "  Rechazado: la plaza esta ocupada por " << placaActiva[f][c] << ".\n";
    } else if (estado[f][c] == LIBRE) {
        estado[f][c] = MANTENIMIENTO;
        cout << "  Plaza (" << piso << "," << plaza << ") ahora esta en MANTENIMIENTO.\n";
    } else {
        estado[f][c] = LIBRE;
        cout << "  Plaza (" << piso << "," << plaza << ") ahora esta LIBRE.\n";
    }
}

// 06 - Estado de ocupacion
void estadoOcupacion() {
    int libres = 0, ocupadas = 0, mant = 0;
    int mejorPiso = -1, mejorOcupadas = 0;  // piso mas ocupado = mas plazas ocupadas

    for (int f = 0; f < pisosActivos; f++) {
        int oc = contarEnPiso(f, OCUPADA);
        libres   += contarEnPiso(f, LIBRE);
        ocupadas += oc;
        mant     += contarEnPiso(f, MANTENIMIENTO);
        if (oc > mejorOcupadas) {  // '>' estricto: en empate se queda el menor piso
            mejorOcupadas = oc;
            mejorPiso = f + 1;
        }
    }
    int totales = pisosActivos * plazasActivas;
    int operativas = totales - mant;

    cout << "\n=== ESTADO DE OCUPACION ===\n";
    cout << "  Plazas totales:  " << totales << "\n";
    cout << "  Libres:          " << libres << "\n";
    cout << "  Ocupadas:        " << ocupadas << "\n";
    cout << "  Mantenimiento:   " << mant << "\n";
    cout << "  Operativas:      " << operativas << "\n";
    if (operativas == 0) {
        cout << "  Ocupacion:       N/A\n";
    } else {
        cout << "  Ocupacion:       " << fixed << setprecision(1)
             << (ocupadas * 100.0 / operativas) << "%\n";
    }
    if (mejorPiso == -1) cout << "  Piso mas ocupado: ninguno (sin vehiculos)\n";
    else cout << "  Piso mas ocupado: " << mejorPiso << " (" << mejorOcupadas << " ocupadas)\n";
}

// 07 - Historial
void historialSalidas() {
    cout << "\n=== HISTORIAL DE SALIDAS ===\n";
    if (nSalidas == 0) {
        cout << "  Aun no hay salidas registradas.\n";
        return;
    }
    cout << left << setw(4) << "#" << setw(12) << "Fecha" << setw(10) << "Placa" << setw(8) << "Piso"
         << setw(8) << "Plaza" << setw(9) << "Entrada" << setw(9) << "Salida"
         << setw(10) << "Dur(min)" << "Cobro\n";
    for (int i = 0; i < nSalidas; i++) {
        cout << left << setw(4) << (i + 1) << setw(12) << histFecha[i] << setw(10) << histPlaca[i]
             << setw(8) << histPiso[i] << setw(8) << histPlaza[i]
             << setw(9) << minutosAHora(histEntrada[i])
             << setw(9) << minutosAHora(histSalida[i])
             << setw(10) << histDuracion[i] << "Bs " << histCobro[i] << "\n";
    }
}

// 08 - Ranking de cobros (ordenamiento burbuja ESTABLE sobre indices)
void rankingCobros() {
    cout << "\n=== RANKING DE COBROS ===\n";
    if (nSalidas == 0) {
        cout << "  No hay salidas para generar el ranking.\n";
        return;
    }
    int orden[MAX_HIST];
    for (int i = 0; i < nSalidas; i++) orden[i] = i;

    for (int i = 0; i < nSalidas - 1; i++) {
        for (int j = 0; j < nSalidas - 1 - i; j++) {
            // Solo se intercambia si el siguiente es ESTRICTAMENTE mayor: estable en empates.
            if (histCobro[orden[j]] < histCobro[orden[j + 1]]) {
                int tmp = orden[j];
                orden[j] = orden[j + 1];
                orden[j + 1] = tmp;
            }
        }
    }

    int limite = (nSalidas < 5) ? nSalidas : 5;
    for (int k = 0; k < limite; k++) {
        int i = orden[k];
        cout << "  " << (k + 1) << ". " << histPlaca[i] << " - Bs " << histCobro[i]
             << " (piso " << histPiso[i] << ", plaza " << histPlaza[i] << ", "
             << histDuracion[i] << " min)\n";
    }
}

// 09 - Cierre del dia (solo la fecha que esta seleccionada)
void cierreDia() {
    cout << "\n=== CIERRE DEL DIA: " << fechaActual << " ===\n";
    int total = 0, sumaDur = 0, cantidad = 0;
    int salidasPorPiso[MAX_PISOS] = {0, 0, 0, 0};

    for (int i = 0; i < nSalidas; i++) {
        if (histFecha[i] == fechaActual) {
            total += histCobro[i];
            sumaDur += histDuracion[i];
            salidasPorPiso[histPiso[i] - 1]++;
            cantidad++;
        }
    }

    cout << "  Total recaudado:   Bs " << total << "\n";
    cout << "  Cantidad de salidas: " << cantidad << "\n";
    if (cantidad == 0) {
        cout << "  Duracion promedio: N/A (sin salidas)\n";
        cout << "  Piso con mas salidas: N/A\n";
        return;
    }
    cout << "  Duracion promedio: " << fixed << setprecision(1)
         << (static_cast<double>(sumaDur) / cantidad) << " min\n";

    int mejorPiso = 1, mejorCant = salidasPorPiso[0];
    for (int f = 1; f < pisosActivos; f++) {
        if (salidasPorPiso[f] > mejorCant) {
            mejorCant = salidasPorPiso[f];
            mejorPiso = f + 1;
        }
    }
    cout << "  Piso con mas salidas: " << mejorPiso << " (" << mejorCant << " salidas)\n";
}

// 10 - Cambiar fecha de operacion. No se admiten vehiculos entre dias.
void cambiarDia() {
    cout << "\n=== CAMBIAR DIA DE OPERACION ===\n";
    if (nActivos > 0) {
        cout << "  No se puede cambiar de fecha: hay " << nActivos
             << " vehiculo(s) activo(s). Registre sus salidas primero.\n";
        return;
    }
    string nuevaFecha = leerFecha("Nueva fecha (AAAA-MM-DD): ");
    if (nuevaFecha <= fechaActual) {
        cout << "  Rechazado: la nueva fecha debe ser posterior a " << fechaActual << ".\n";
        return;
    }
    fechaActual = nuevaFecha;
    cout << "  Dia de operacion actualizado a " << fechaActual << ".\n";
}

// 11 - Analisis estadistico sobre todas las salidas registradas
long double combinacion(int n, int k) {
    if (k < 0 || k > n) return 0.0L;
    if (k > n - k) k = n - k;
    long double r = 1.0L;
    for (int i = 1; i <= k; i++) r = r * (n - k + i) / i;
    return r;
}

long double probabilidadBinomial(int n, int k, long double p) {
    if (p <= 0.0L) return (k == 0) ? 1.0L : 0.0L;
    if (p >= 1.0L) return (k == n) ? 1.0L : 0.0L;
    return combinacion(n, k) * pow(p, k) * pow(1.0L - p, n - k);
}

long double cdfNormalEstandar(long double z) {
    return 0.5L * (1.0L + erf(z / sqrt(2.0L)));
}

void analisisEstadistico() {
    cout << "\n=== ANALISIS ESTADISTICO GENERAL ===\n";
    if (nSalidas == 0) {
        cout << "  No hay salidas registradas para analizar.\n";
        return;
    }

    int datos[MAX_HIST];
    long long suma = 0;
    int mayores60 = 0, mayores120 = 0;
    int minimo = histDuracion[0], maximo = histDuracion[0];
    for (int i = 0; i < nSalidas; i++) {
        datos[i] = histDuracion[i];
        suma += histDuracion[i];
        if (histDuracion[i] > 60) mayores60++;
        if (histDuracion[i] > 120) mayores120++;
        if (histDuracion[i] < minimo) minimo = histDuracion[i];
        if (histDuracion[i] > maximo) maximo = histDuracion[i];
    }

    // Ordenamiento burbuja de una copia para mediana y moda.
    for (int i = 0; i < nSalidas - 1; i++) {
        for (int j = 0; j < nSalidas - 1 - i; j++) {
            if (datos[j] > datos[j + 1]) {
                int aux = datos[j]; datos[j] = datos[j + 1]; datos[j + 1] = aux;
            }
        }
    }

    double media = static_cast<double>(suma) / nSalidas;
    double mediana = (nSalidas % 2 == 1)
        ? datos[nSalidas / 2]
        : (datos[nSalidas / 2 - 1] + datos[nSalidas / 2]) / 2.0;
    int frecuenciaModa = 1, frecuenciaActual = 1;
    for (int i = 1; i < nSalidas; i++) {
        if (datos[i] == datos[i - 1]) frecuenciaActual++;
        else frecuenciaActual = 1;
        if (frecuenciaActual > frecuenciaModa) frecuenciaModa = frecuenciaActual;
    }
    double sumaCuadrados = 0.0;
    for (int i = 0; i < nSalidas; i++) {
        double diferencia = histDuracion[i] - media;
        sumaCuadrados += diferencia * diferencia;
    }
    double varianza = sumaCuadrados / nSalidas; // varianza poblacional
    double desviacion = sqrt(varianza);

    cout << fixed << setprecision(2);
    cout << "\n-- Estadistica descriptiva (duracion en minutos) --\n";
    cout << "  Registros analizados: " << nSalidas << "\n";
    cout << "  Media: " << media << " min\n";
    cout << "  Mediana: " << mediana << " min\n";
    cout << "  Moda: ";
    if (frecuenciaModa == 1) {
        cout << "no existe (todas las duraciones aparecen una sola vez)\n";
    } else {
        bool primeraModa = true;
        for (int i = 0; i < nSalidas; i++) {
            if (i > 0 && datos[i] == datos[i - 1]) continue;
            int frecuencia = 1;
            for (int j = i + 1; j < nSalidas && datos[j] == datos[i]; j++) frecuencia++;
            if (frecuencia == frecuenciaModa) {
                if (!primeraModa) cout << ", ";
                cout << datos[i];
                primeraModa = false;
            }
        }
        cout << " min (frecuencia " << frecuenciaModa << ")\n";
    }
    cout << "  Minimo: " << minimo << " min | Maximo: " << maximo << " min\n";
    cout << "  Varianza poblacional: " << varianza << "\n";
    cout << "  Desviacion estandar poblacional: " << desviacion << " min\n";

    int intervalos[5] = {0, 0, 0, 0, 0};
    for (int i = 0; i < nSalidas; i++) {
        if (histDuracion[i] <= 30) intervalos[0]++;
        else if (histDuracion[i] <= 60) intervalos[1]++;
        else if (histDuracion[i] <= 120) intervalos[2]++;
        else if (histDuracion[i] <= 180) intervalos[3]++;
        else intervalos[4]++;
    }
    cout << "\n-- Distribucion de frecuencias --\n";
    const string etiquetas[5] = {"1-30", "31-60", "61-120", "121-180", "Mas de 180"};
    for (int i = 0; i < 5; i++)
        cout << "  " << setw(12) << left << etiquetas[i] << intervalos[i]
             << " vehiculo(s) (" << (100.0 * intervalos[i] / nSalidas) << "%)\n";

    long double p60 = static_cast<long double>(mayores60) / nSalidas;
    long double p120 = static_cast<long double>(mayores120) / nSalidas;
    cout << "\n-- Probabilidades empiricas --\n";
    cout << "  P(duracion > 60 min): " << (100.0L * p60) << "%\n";
    cout << "  P(duracion > 120 min): " << (100.0L * p120) << "%\n";

    int k = leerEnteroEnRango("\nCantidad exacta de vehiculos para modelo binomial (0-" + to_string(nSalidas) + "): ", 0, nSalidas);
    cout << "  P(X = " << k << ") con n=" << nSalidas << " y p=P(duracion>60): "
         << (100.0L * probabilidadBinomial(nSalidas, k, p60)) << "%\n";

    cout << "\n-- Aproximacion normal --\n";
    if (desviacion == 0.0) {
        cout << "  Desviacion estandar cero: no se puede estandarizar una duracion distinta de la media.\n";
    } else {
        long double z60 = (60.0L - media) / desviacion;
        long double z120 = (120.0L - media) / desviacion;
        cout << "  P(X > 60) aproximada: " << (100.0L * (1.0L - cdfNormalEstandar(z60))) << "%\n";
        cout << "  P(X > 120) aproximada: " << (100.0L * (1.0L - cdfNormalEstandar(z120))) << "%\n";
    }

    cout << "\nNota: el analisis descriptivo y las probabilidades usan todas las salidas de todos los dias.\n";
}

// 12 - Prediccion de salidas para el siguiente dia mediante regresion lineal.
void prediccionDiaria() {
    cout << "\n=== PREDICCION DE SALIDAS DEL SIGUIENTE DIA ===\n";
    int inicio = fechaADias(fechaInicioSistema);
    int fin = fechaADias(fechaActual);
    int dias = fin - inicio + 1;
    if (dias < 2) {
        cout << "  Se necesitan al menos dos dias calendario. Use la opcion 10 para avanzar de dia.\n";
        return;
    }
    if (dias > MAX_HIST) {
        cout << "  El periodo supera el limite de " << MAX_HIST << " dias para esta regresion.\n";
        return;
    }
    int salidasDia[MAX_HIST] = {0};
    for (int i = 0; i < nSalidas; i++) {
        int indice = fechaADias(histFecha[i]) - inicio;
        if (indice >= 0 && indice < dias) salidasDia[indice]++;
    }

    double sumaX = 0.0, sumaY = 0.0, sumaXY = 0.0, sumaX2 = 0.0;
    for (int i = 0; i < dias; i++) {
        double x = i + 1;
        double y = salidasDia[i];
        sumaX += x; sumaY += y; sumaXY += x * y; sumaX2 += x * x;
    }
    double divisor = dias * sumaX2 - sumaX * sumaX;
    if (divisor == 0.0) {
        cout << "  No hay suficientes fechas distintas para calcular la regresion.\n";
        return;
    }
    double pendiente = (dias * sumaXY - sumaX * sumaY) / divisor;
    double intercepto = (sumaY - pendiente * sumaX) / dias;
    double estimacion = intercepto + pendiente * (dias + 1);
    if (estimacion < 0.0) estimacion = 0.0;

    cout << fixed << setprecision(2);
    cout << "  Dias considerados: " << dias << " (incluye dias con cero salidas)\n";
    cout << "  Pendiente: " << pendiente << " | Intercepto: " << intercepto << "\n";
    cout << "  Salidas estimadas para el siguiente dia: " << estimacion << " vehiculo(s).\n";
    cout << "  Esta es una tendencia lineal basada en el historial, no una garantia.\n";
}

// ============================ MENU / MAIN ============================

void mostrarMenu() {
    cout << "\n========== CAMPUSPARK | " << fechaActual << " ==========\n"
         << " 01. Visualizar mapa\n"
         << " 02. Registrar ingreso\n"
         << " 03. Registrar salida\n"
         << " 04. Buscar vehiculo\n"
         << " 05. Administrar mantenimiento\n"
         << " 06. Estado de ocupacion\n"
         << " 07. Historial de salidas\n"
         << " 08. Ranking de cobros\n"
         << " 09. Cierre del dia (fecha actual)\n"
         << " 10. Cambiar dia de operacion\n"
         << " 11. Analisis estadistico\n"
         << " 12. Prediccion de salidas\n"
         << " 00. Terminar\n"
         << "================================\n";
}

int leerOpcion() {
    while (true) {
        string t = recortar(leerLinea("Opcion: "));
        int v = 0;
        if (parsearEntero(t, v) && v >= 0 && v <= 12) return v;
        cout << "  Opcion invalida. Ingrese un numero del 0 al 12.\n";
    }
}

int main() {
    inicializarDatos();
    configurarEstacionamiento();
    fechaActual = leerFecha("Fecha inicial de operacion (AAAA-MM-DD): ");
    fechaInicioSistema = fechaActual;

    int opcion = -1;
    while (opcion != 0) {
        mostrarMenu();
        opcion = leerOpcion();
        switch (opcion) {
            case 1: imprimirMapa();              break;
            case 2: registrarIngreso();          break;
            case 3: registrarSalida();           break;
            case 4: buscarVehiculo();            break;
            case 5: administrarMantenimiento();  break;
            case 6: estadoOcupacion();           break;
            case 7: historialSalidas();          break;
            case 8: rankingCobros();             break;
            case 9: cierreDia();                 break;
            case 10: cambiarDia();             break;
            case 11: analisisEstadistico();    break;
            case 12: prediccionDiaria();       break;
            case 0: cout << "\nHasta luego.\n";  break;
        }
    }
    return 0;
}
