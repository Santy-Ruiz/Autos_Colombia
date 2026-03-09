const baseDatos = {
    mensualidadesActivas: ['ABC123', 'XYZ789', 'DEF456'], // Placas con pago al día
    celdas: [
        { id: 1, estado: 'LIBRE' },
        { id: 2, estado: 'LIBRE' },
        { id: 3, estado: 'LIBRE' },
        { id: 4, estado: 'LIBRE' },
        { id: 5, estado: 'LIBRE' }
    ],
    movimientos: [] // Vehículos actualmente dentro
};

// Elementos del DOM
const formEntrada = document.getElementById('form-entrada');
const selectCelda = document.getElementById('celda');
const listaVehiculos = document.getElementById('lista-vehiculos');
const mensajeSistema = document.getElementById('mensaje-sistema');

// Inicializar el sistema
function inicializar() {
    actualizarSelectCeldas();
    actualizarTablaVehiculos();
}

// Actualizar el menú desplegable de celdas libres
function actualizarSelectCeldas() {
    selectCelda.innerHTML = '<option value="">Seleccione una celda...</option>';
    baseDatos.celdas.forEach(celda => {
        if (celda.estado === 'LIBRE') {
            const option = document.createElement('option');
            option.value = celda.id;
            option.textContent = `Celda ${celda.id}`;
            selectCelda.appendChild(option);
        }
    });
}

// Mostrar mensajes en pantalla
function mostrarMensaje(texto, tipo) {
    mensajeSistema.textContent = texto;
    mensajeSistema.className = `mensaje ${tipo}`;
    setTimeout(() => { mensajeSistema.textContent = ''; }, 4000);
}

// RF01, RF02, RF03, RF04: Registrar Entrada
formEntrada.addEventListener('submit', function(e) {
    e.preventDefault();
    
    const placa = document.getElementById('placa').value.toUpperCase();
    const idCelda = parseInt(document.getElementById('celda').value);
    const novedad = document.getElementById('novedad').value;

    // Validación de Mensualidad (RF02)
    if (!baseDatos.mensualidadesActivas.includes(placa)) {
        mostrarMensaje('Error: El vehículo no tiene una mensualidad activa o registrada.', 'error');
        return;
    }

    // Registrar en movimientos
    const fechaHora = new Date();
    baseDatos.movimientos.push({
        placa: placa,
        idCelda: idCelda,
        horaEntrada: fechaHora.toLocaleTimeString(),
        novedad: novedad
    });

    // Ocupar Celda (RF03)
    const celdaIndex = baseDatos.celdas.findIndex(c => c.id === idCelda);
    baseDatos.celdas[celdaIndex].estado = 'OCUPADA';

    mostrarMensaje('Entrada registrada exitosamente.', 'exito');
    formEntrada.reset();
    actualizarSelectCeldas();
    actualizarTablaVehiculos();
});

// RF05: Registrar Salida
function registrarSalida(placa, idCelda) {
    // Eliminar de movimientos (simulando que se guarda en historial)
    baseDatos.movimientos = baseDatos.movimientos.filter(mov => mov.placa !== placa);

    // Liberar Celda
    const celdaIndex = baseDatos.celdas.findIndex(c => c.id === idCelda);
    baseDatos.celdas[celdaIndex].estado = 'LIBRE';

    mostrarMensaje(`Salida del vehículo ${placa} registrada. Celda ${idCelda} liberada.`, 'exito');
    actualizarSelectCeldas();
    actualizarTablaVehiculos();
}

// Actualizar la vista de la tabla
function actualizarTablaVehiculos() {
    listaVehiculos.innerHTML = '';
    baseDatos.movimientos.forEach(mov => {
        const fila = document.createElement('tr');
        fila.innerHTML = `
            <td><strong>${mov.placa}</strong></td>
            <td>Celda ${mov.idCelda}</td>
            <td>${mov.horaEntrada}</td>
            <td>${mov.novedad || 'Ninguna'}</td>
            <td>
                <button class="btn-danger" onclick="registrarSalida('${mov.placa}', ${mov.idCelda})">
                    Registrar Salida
                </button>
            </td>
        `;
        listaVehiculos.appendChild(fila);
    });
}

// Iniciar
inicializar();