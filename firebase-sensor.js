/**
 * ============================================================
 * ARCHIVO: js/firebase-sensor.js
 * DESCRIPCIÓN: Módulo de conexión con Firebase Realtime Database.
 *              Obtiene temperatura y humedad cada N segundos,
 *              notifica a los suscriptores y actualiza la UI
 *              de estado (badge + tarjetas de valor).
 *
 * EDICIÓN:
 *   — Cambiar endpoint: edita URL_FIREBASE
 *   — Cambiar intervalo de polling: edita INTERVALO_MS
 *   — Para suscribirse a nuevos datos desde otro JS:
 *       window.SENSOR.onDatos(callback)
 * ============================================================
 */

'use strict';

/* ============================================================
   SECCIÓN 1 — CONFIGURACIÓN
   ============================================================ */

/** URL del endpoint REST de Firebase. Cambiar aquí si el sensor cambia. */
const URL_FIREBASE = 'https://iotx-a30e8-default-rtdb.firebaseio.com/sensor.json';

/** Intervalo de actualización en milisegundos (3000 = 3 segundos) */
const INTERVALO_MS = 3000;

/** Rango de temperatura esperado para normalizar visualizaciones */
const TEMP_MIN_ESPERADA = 0;    // °C — ajustar según entorno
const TEMP_MAX_ESPERADA = 50;   // °C

/** Rango de humedad esperado */
const HUMI_MIN_ESPERADA = 0;    // %
const HUMI_MAX_ESPERADA = 100;  // %


/* ============================================================
   SECCIÓN 2 — ESTADO INTERNO
   ============================================================ */

/** Último objeto de datos recibido: { temperatura, humedad } */
let datosActuales = { temperatura: null, humedad: null };

/** Historial de lecturas de la sesión (últimas 30) */
const historialDatos = [];
const MAX_HISTORIAL  = 30;

/** Estadísticas de sesión */
let tempMax = -Infinity;
let tempMin =  Infinity;

/** Lista de funciones suscriptoras que reciben nuevos datos */
const suscriptores = [];

/** Referencia al setInterval para poder cancelarlo */
let idIntervalo = null;


/* ============================================================
   FUNCIÓN: obtenerDatos
   Hace un fetch al endpoint de Firebase y procesa la respuesta.
   Si hay error de red, actualiza el badge a estado "error".
   ============================================================ */
async function obtenerDatos() {
  try {
    const respuesta = await fetch(URL_FIREBASE);

    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);

    const datos = await respuesta.json();

    // Validar que el JSON tiene las propiedades esperadas
    if (typeof datos.temperatura === 'undefined' || typeof datos.humedad === 'undefined') {
      throw new Error('Formato inesperado del JSON');
    }

    // Actualizar estado interno
    datosActuales = {
      temperatura: parseFloat(datos.temperatura.toFixed(2)),
      humedad:     parseFloat(datos.humedad.toFixed(2)),
    };

    // Guardar en historial circular
    historialDatos.push({ ...datosActuales, tiempo: Date.now() });
    if (historialDatos.length > MAX_HISTORIAL) historialDatos.shift();

    // Actualizar estadísticas
    if (datosActuales.temperatura > tempMax) tempMax = datosActuales.temperatura;
    if (datosActuales.temperatura < tempMin) tempMin = datosActuales.temperatura;

    // Notificar suscriptores (los gráficos)
    suscriptores.forEach(fn => fn(datosActuales, historialDatos));

    // Actualizar UI
    actualizarBadgeEstado('activo', 'En línea');
    actualizarTarjetasValor();

  } catch (error) {
    console.error('[SENSOR] Error al obtener datos:', error.message);
    actualizarBadgeEstado('error', 'Sin señal');
  }
}


/* ============================================================
   FUNCIÓN: actualizarBadgeEstado
   Cambia la apariencia del badge de conexión en el encabezado.

   @param {'activo'|'error'|'esperando'} estado
   @param {string} texto - Texto mostrado al usuario
   ============================================================ */
function actualizarBadgeEstado(estado, texto) {
  const badge = document.getElementById('badge-estado');
  const textoEl = document.getElementById('texto-estado');
  const horaEl  = document.getElementById('texto-ultima-actualizacion');
  if (!badge || !textoEl) return;

  // Quitar todas las clases de estado antes de aplicar la nueva
  badge.classList.remove('badge-esperando', 'badge-activo', 'badge-error');
  badge.classList.add(`badge-${estado}`);
  textoEl.textContent = texto;

  // Mostrar hora de última actualización
  if (estado === 'activo' && horaEl) {
    const ahora = new Date();
    horaEl.textContent = `Última: ${ahora.toLocaleTimeString('es-CL')}`;
  }
}


/* ============================================================
   FUNCIÓN: actualizarTarjetasValor
   Rellena los elementos del HTML con los valores actuales.
   Anima el cambio de color si el número cambió.
   ============================================================ */
function actualizarTarjetasValor() {
  const { temperatura, humedad } = datosActuales;

  // Helper: actualiza un elemento y aplica flash de color
  const fijarValor = (idEl, texto) => {
    const el = document.getElementById(idEl);
    if (!el) return;
    el.textContent = texto;
    el.style.color = '#fff';
    setTimeout(() => { el.style.color = ''; }, 600);
  };

  fijarValor('valor-temperatura', `${temperatura} °C`);
  fijarValor('valor-humedad',     `${humedad} %`);
  fijarValor('valor-temp-max',    tempMax === -Infinity ? '—' : `${tempMax} °C`);
  fijarValor('valor-temp-min',    tempMin ===  Infinity ? '—' : `${tempMin} °C`);

  // Actualizar badges dentro de las tarjetas de gráfico
  const badgeTemp = document.getElementById('badge-temp-tarjeta');
  const badgeHum  = document.getElementById('badge-hum-tarjeta');
  if (badgeTemp) badgeTemp.textContent = `${temperatura} °C`;
  if (badgeHum)  badgeHum.textContent  = `${humedad} %`;
}


/* ============================================================
   FUNCIÓN: normalizarTemperatura
   Convierte un valor de temperatura a rango 0–1 para usar
   en las visualizaciones (escala de tamaño, color, etc.).

   @param {number} temp - Temperatura en °C
   @returns {number} valor entre 0 y 1
   ============================================================ */
function normalizarTemperatura(temp) {
  const normalizado = (temp - TEMP_MIN_ESPERADA) / (TEMP_MAX_ESPERADA - TEMP_MIN_ESPERADA);
  return Math.max(0, Math.min(1, normalizado)); // Clamp [0, 1]
}


/* ============================================================
   FUNCIÓN: normalizarHumedad
   Convierte humedad a rango 0–1.

   @param {number} hum - Humedad en %
   @returns {number} valor entre 0 y 1
   ============================================================ */
function normalizarHumedad(hum) {
  const normalizado = (hum - HUMI_MIN_ESPERADA) / (HUMI_MAX_ESPERADA - HUMI_MIN_ESPERADA);
  return Math.max(0, Math.min(1, normalizado));
}


/* ============================================================
   FUNCIÓN: colorTemperatura
   Devuelve un THREE.Color interpolando entre azul (frío)
   y rojo (caliente) según el valor normalizado.

   @param {number} normalizado - Valor entre 0 y 1
   @returns {THREE.Color}
   ============================================================ */
function colorTemperatura(normalizado) {
  // Frío: HSL(210°, azul) → Caliente: HSL(0°, rojo)
  const h = (1 - normalizado) * 210 / 360;
  return new THREE.Color().setHSL(h, 1, 0.55);
}


/* ============================================================
   API PÚBLICA: window.SENSOR
   Expone métodos para que graficos.js interactúe con este módulo.
   ============================================================ */
window.SENSOR = {

  /**
   * Suscribirse a nuevos datos del sensor.
   * El callback recibe (datosActuales, historialDatos) en cada lectura.
   *
   * @param {Function} callback
   */
  onDatos(callback) {
    suscriptores.push(callback);
  },

  /**
   * Devuelve el último objeto de datos recibido.
   * @returns {{ temperatura: number|null, humedad: number|null }}
   */
  getDatos() {
    return { ...datosActuales };
  },

  /**
   * Devuelve una copia del historial de lecturas.
   * @returns {Array}
   */
  getHistorial() {
    return [...historialDatos];
  },

  /** Normaliza temperatura a 0–1 */
  normTemp: normalizarTemperatura,

  /** Normaliza humedad a 0–1 */
  normHum: normalizarHumedad,

  /** Genera color Three.js para temperatura */
  colorTemp: colorTemperatura,

  /** Inicia el polling periódico */
  iniciar() {
    obtenerDatos(); // Primera lectura inmediata
    idIntervalo = setInterval(obtenerDatos, INTERVALO_MS);
  },

  /** Detiene el polling */
  detener() {
    clearInterval(idIntervalo);
    idIntervalo = null;
  },

  /** Fuerza una lectura inmediata (botón "Actualizar Ahora") */
  actualizar() {
    return obtenerDatos();
  },
};


/* ============================================================
   SECCIÓN 3 — ARRANQUE AUTOMÁTICO
   El polling comienza en cuanto el DOM está listo.
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  window.SENSOR.iniciar();
});
