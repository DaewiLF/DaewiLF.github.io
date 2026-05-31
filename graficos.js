'use strict';

window.GRAFICOS = {};

const MAX_PUNTOS = 100;

let chartTemperatura = null;
let chartHumedad = null;
let chartHistorial = null;

function obtenerLabels(historial) {
    return historial.map((_, i) => i + 1);
}

function crearGraficoTemperatura() {

    const ctx = document
        .getElementById('canvas-termometro')
        .getContext('2d');

    chartTemperatura = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Temperatura (°C)',
                data: [],
                borderWidth: 3,
                tension: 0.3,
                fill: true,
                backgroundColor: 'rgba(255,99,132,0.15)',
                borderColor: '#ff6384'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: true
        }
    });
}

function crearGraficoHumedad() {

    const ctx = document
        .getElementById('canvas-humedad')
        .getContext('2d');

    chartHumedad = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Humedad (%)',
                data: [],
                borderWidth: 3,
                tension: 0.3,
                fill: true,
                backgroundColor: 'rgba(54,162,235,0.15)',
                borderColor: '#36a2eb'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: true
        }
    });
}

function crearGraficoHistorial() {

    const ctx = document
        .getElementById('canvas-historial')
        .getContext('2d');

    chartHistorial = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Temperatura (°C)',
                    data: [],
                    borderWidth: 3,
                    tension: 0.3,
                    borderColor: '#ff6384'
                },
                {
                    label: 'Humedad (%)',
                    data: [],
                    borderWidth: 3,
                    tension: 0.3,
                    borderColor: '#36a2eb'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: true,
            interaction: {
                mode: 'index',
                intersect: false
            },
            plugins: {
                legend: {
                    display: true
                }
            }
        }
    });
}

function actualizarGraficos(datos, historial) {

    if (!historial || historial.length === 0) return;

    const ultimos = historial.slice(-MAX_PUNTOS);

    const labels = obtenerLabels(ultimos);

    const temperaturas = ultimos.map(
        item => item.temperatura
    );

    const humedades = ultimos.map(
        item => item.humedad
    );

    if (chartTemperatura) {

        chartTemperatura.data.labels = labels;

        chartTemperatura.data.datasets[0].data =
            temperaturas;

        chartTemperatura.update('none');
    }

    if (chartHumedad) {

        chartHumedad.data.labels = labels;

        chartHumedad.data.datasets[0].data =
            humedades;

        chartHumedad.update('none');
    }

    if (chartHistorial) {

        chartHistorial.data.labels = labels;

        chartHistorial.data.datasets[0].data =
            temperaturas;

        chartHistorial.data.datasets[1].data =
            humedades;

        chartHistorial.update('none');
    }
}

window.GRAFICOS['canvas-termometro'] = {

    iniciar() {

        if (!chartTemperatura) {

            document
                .getElementById('canvas-termometro')
                .classList.remove('d-none');

            crearGraficoTemperatura();

            window.SENSOR.onDatos(actualizarGraficos);

            actualizarGraficos(
                window.SENSOR.getDatos(),
                window.SENSOR.getHistorial()
            );
        }
    },

    detener() {

        if (chartTemperatura) {

            chartTemperatura.destroy();
            chartTemperatura = null;
        }
    }
};

window.GRAFICOS['canvas-humedad'] = {

    iniciar() {

        if (!chartHumedad) {

            document
                .getElementById('canvas-humedad')
                .classList.remove('d-none');

            crearGraficoHumedad();

            actualizarGraficos(
                window.SENSOR.getDatos(),
                window.SENSOR.getHistorial()
            );
        }
    },

    detener() {

        if (chartHumedad) {

            chartHumedad.destroy();
            chartHumedad = null;
        }
    }
};

window.GRAFICOS['canvas-historial'] = {

    iniciar() {

        if (!chartHistorial) {

            document
                .getElementById('canvas-historial')
                .classList.remove('d-none');

            crearGraficoHistorial();

            actualizarGraficos(
                window.SENSOR.getDatos(),
                window.SENSOR.getHistorial()
            );
        }
    },

    detener() {

        if (chartHistorial) {

            chartHistorial.destroy();
            chartHistorial = null;
        }
    }
};