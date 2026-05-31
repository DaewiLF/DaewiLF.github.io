/**
 * ============================================================
 * ARCHIVO: js/controles.js
 * DESCRIPCIÓN: Gestiona los botones del panel IoT.
 *              Conecta los botones del HTML con las funciones
 *              iniciar() y detener() de cada gráfico.
 *
 * EDICIÓN: Para agregar un nuevo gráfico, añade una entrada
 *          al array CONFIGURACION_GRAFICOS con sus ids.
 * ============================================================
 */

'use strict';

/* ============================================================
   SECCIÓN 1 — CONFIGURACIÓN DE GRÁFICOS
   Lista completa de tarjetas. Agregar aquí para soportar
   más gráficos sin modificar el resto del código.
   ============================================================ */
const CONFIGURACION_GRAFICOS = [
  {
    idCanvas:     'canvas-termometro',
    idBtnActivar: 'btn-activar-termometro',
    idBtnDetener: 'btn-detener-termometro',
    idTarjeta:    'tarjeta-termometro',
  },
  {
    idCanvas:     'canvas-humedad',
    idBtnActivar: 'btn-activar-humedad',
    idBtnDetener: 'btn-detener-humedad',
    idTarjeta:    'tarjeta-humedad',
  },
  {
    idCanvas:     'canvas-historial',
    idBtnActivar: 'btn-activar-historial',
    idBtnDetener: 'btn-detener-historial',
    idTarjeta:    'tarjeta-historial',
  },
];


/* ============================================================
   SECCIÓN 2 — ESTADO
   Registra qué gráficos están activos para no reiniciarlos.
   ============================================================ */
const estadoGraficos = {};


/* ============================================================
   FUNCIÓN: mostrarCanvas
   Hace visible el <canvas> quitando la clase 'd-none' de Bootstrap.

   @param {string} idCanvas
   ============================================================ */
function mostrarCanvas(idCanvas) {
  const canvas = document.getElementById(idCanvas);
  if (!canvas) return;
  canvas.classList.remove('d-none');
  void canvas.offsetWidth; // Fuerza reflow para trigger de animación CSS
}


/* ============================================================
   FUNCIÓN: ocultarCanvas
   Oculta el <canvas> volviendo a aplicar 'd-none'.

   @param {string} idCanvas
   ============================================================ */
function ocultarCanvas(idCanvas) {
  const canvas = document.getElementById(idCanvas);
  if (!canvas) return;
  canvas.classList.add('d-none');
}


/* ============================================================
   FUNCIÓN: activarGrafico
   Inicia la escena Three.js e intercambia los botones.

   @param {Object} config - Entrada de CONFIGURACION_GRAFICOS
   ============================================================ */
function activarGrafico(config) {
  const { idCanvas, idBtnActivar, idBtnDetener, idTarjeta } = config;
  if (estadoGraficos[idCanvas]) return; // Ya está activo

  const grafico = window.GRAFICOS[idCanvas];
  if (!grafico) {
    console.warn(`[CONTROLES] Gráfico no encontrado: ${idCanvas}`);
    return;
  }

  mostrarCanvas(idCanvas);
  grafico.iniciar();
  estadoGraficos[idCanvas] = true;

  document.getElementById(idBtnActivar)?.classList.add('d-none');
  document.getElementById(idBtnDetener)?.classList.remove('d-none');
  document.getElementById(idTarjeta)?.classList.add('activa');
}


/* ============================================================
   FUNCIÓN: detenerGrafico
   Detiene la escena y restaura el estado visual del botón.

   @param {Object} config
   ============================================================ */
function detenerGrafico(config) {
  const { idCanvas, idBtnActivar, idBtnDetener, idTarjeta } = config;
  if (!estadoGraficos[idCanvas]) return; // Ya está detenido

  const grafico = window.GRAFICOS[idCanvas];
  if (!grafico) return;

  grafico.detener();
  estadoGraficos[idCanvas] = false;

  ocultarCanvas(idCanvas);
  document.getElementById(idBtnActivar)?.classList.remove('d-none');
  document.getElementById(idBtnDetener)?.classList.add('d-none');
  document.getElementById(idTarjeta)?.classList.remove('activa');
}


/* ============================================================
   FUNCIÓN: registrarBotonesIndividuales
   Adjunta los listeners de click a cada par de botones.
   ============================================================ */
function registrarBotonesIndividuales() {
  CONFIGURACION_GRAFICOS.forEach(config => {
    document.getElementById(config.idBtnActivar)
      ?.addEventListener('click', () => activarGrafico(config));

    document.getElementById(config.idBtnDetener)
      ?.addEventListener('click', () => detenerGrafico(config));
  });
}


/* ============================================================
   FUNCIÓN: registrarBotonesGlobales
   Conecta "Activar Todos", "Detener Todos" y "Actualizar Ahora".
   ============================================================ */
function registrarBotonesGlobales() {
  document.getElementById('btn-activar-todos')
    ?.addEventListener('click', () => CONFIGURACION_GRAFICOS.forEach(activarGrafico));

  document.getElementById('btn-detener-todos')
    ?.addEventListener('click', () => CONFIGURACION_GRAFICOS.forEach(detenerGrafico));

  const btnActualizar = document.getElementById('btn-actualizar-ahora');
  btnActualizar?.addEventListener('click', async () => {
    // Efecto visual de carga en el botón
    btnActualizar.classList.add('cargando');
    await window.SENSOR.actualizar();
    setTimeout(() => btnActualizar.classList.remove('cargando'), 600);
  });
}


/* ============================================================
   FUNCIÓN: ajustarRenderers
   Reescala los renderers activos al cambiar el tamaño de ventana.
   ============================================================ */
function ajustarRenderers() {
  CONFIGURACION_GRAFICOS.forEach(({ idCanvas }) => {
    if (!estadoGraficos[idCanvas]) return;
    const canvas = document.getElementById(idCanvas);
    if (!canvas) return;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
      canvas.width  = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    }
  });
}


/* ============================================================
   SECCIÓN 3 — ARRANQUE AL CARGAR EL DOM
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  registrarBotonesIndividuales();
  registrarBotonesGlobales();

  // Ajuste responsivo con debounce
  let timerResize;
  window.addEventListener('resize', () => {
    clearTimeout(timerResize);
    timerResize = setTimeout(ajustarRenderers, 150);
  });
});
