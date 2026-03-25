const bd = {
    usuarios: [], // { doc, nombre, telefono, estado, fechaVencimiento }
    vehiculos: [], // { placa, doc_usuario }
    celdas: [
        { id: 'A1', estado: 'LIBRE' }, { id: 'A2', estado: 'LIBRE' },
        { id: 'B1', estado: 'LIBRE' }, { id: 'B2', estado: 'MANTENIMIENTO' }
    ],
    movimientos: [],
    transacciones: [] // NUEVO: Historial de pagos
};

// --- NAVEGACIÓN ---
function mostrarSeccion(idSeccion) {
    document.querySelectorAll('.panel').forEach(panel => panel.classList.add('oculto'));
    document.getElementById(idSeccion).classList.remove('oculto');
    
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    event.currentTarget.classList.add('active');
}

function mostrarMensaje(texto, tipo) {
    const msj = document.getElementById('mensaje-sistema');
    msj.textContent = texto; msj.className = `mensaje ${tipo}`;
    setTimeout(() => msj.textContent = '', 3500);
}

// --- MÓDULO: GESTIÓN DE USUARIOS ---
document.getElementById('form-usuario').addEventListener('submit', function(e) {
    e.preventDefault();
    const doc = document.getElementById('doc-usuario').value;
    const nombre = document.getElementById('nom-usuario').value;
    const tel = document.getElementById('tel-usuario').value;
    const placa = document.getElementById('placa-usuario').value.toUpperCase();

    if (bd.usuarios.find(u => u.doc === doc)) {
        mostrarMensaje('Error: El documento ya está registrado.', 'error');
        return;
    }
    if (bd.vehiculos.find(v => v.placa === placa)) {
        mostrarMensaje('Error: La placa ya está asociada a otro vehículo.', 'error');
        return;
    }

    // Nace VENCIDO por defecto y con fecha de hoy, debe pagar para activarse
    const hoy = new Date().toISOString().split('T')[0];
    bd.usuarios.push({ doc, nombre, telefono: tel, estado: 'VENCIDO', fechaVencimiento: hoy });
    bd.vehiculos.push({ placa, doc_usuario: doc });
    
    mostrarMensaje('Usuario registrado. Por favor proceda a Facturación.', 'exito');
    this.reset();
    renderizarUsuarios();
});

function alternarEstadoUsuario(doc) {
    const usuario = bd.usuarios.find(u => u.doc === doc);
    usuario.estado = usuario.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    mostrarMensaje(`Estado del usuario actualizado a ${usuario.estado}`, 'exito');
    renderizarUsuarios();
}

function renderizarUsuarios() {
    const tbody = document.getElementById('lista-usuarios');
    tbody.innerHTML = '';
    bd.usuarios.forEach(u => {
        // Soporte para múltiples vehículos (como tienes en tus datos de prueba)
        const vehiculosAsociados = bd.vehiculos.filter(v => v.doc_usuario === u.doc).map(v => v.placa).join(', ');
        const btnClass = u.estado === 'ACTIVO' ? 'btn-danger' : 'btn-warning';
        const btnText = u.estado === 'ACTIVO' ? 'Inactivar' : 'Activar';
        const estadoEstilo = u.estado === 'ACTIVO' ? 'color: green;' : 'color: red;';
        
        tbody.innerHTML += `
            <tr>
                <td>${u.doc}</td><td>${u.nombre}</td><td>${vehiculosAsociados || 'N/A'}</td>
                <td>${u.fechaVencimiento}</td>
                <td style="${estadoEstilo} font-weight:bold;">${u.estado}</td>
                <td><button class="${btnClass}" onclick="alternarEstadoUsuario('${u.doc}')">${btnText}</button></td>
            </tr>`;
    });
}

// --- MÓDULO: GESTIÓN DE CELDAS ---
document.getElementById('form-celda').addEventListener('submit', function(e) {
    e.preventDefault();
    const idCelda = document.getElementById('id-celda').value.toUpperCase();

    if (bd.celdas.find(c => c.id === idCelda)) {
        mostrarMensaje('Error: La celda ya existe.', 'error');
        return;
    }

    bd.celdas.push({ id: idCelda, estado: 'LIBRE' });
    mostrarMensaje(`Celda ${idCelda} creada exitosamente.`, 'exito');
    this.reset();
    actualizarVistasCeldas();
});

function alternarMantenimiento(idCelda) {
    const celda = bd.celdas.find(c => c.id === idCelda);
    if (celda.estado === 'OCUPADA') {
        mostrarMensaje('No se puede modificar una celda ocupada.', 'error');
        return;
    }
    celda.estado = celda.estado === 'LIBRE' ? 'MANTENIMIENTO' : 'LIBRE';
    actualizarVistasCeldas();
}

function actualizarVistasCeldas() {
    const grid = document.getElementById('grid-celdas');
    grid.innerHTML = '';
    bd.celdas.forEach(c => {
        const div = document.createElement('div');
        div.className = `celda-item estado-${c.estado}`;
        div.innerHTML = `${c.id}<br><small>${c.estado}</small>`;
        div.onclick = () => alternarMantenimiento(c.id);
        grid.appendChild(div);
    });

    const select = document.getElementById('celda');
    select.innerHTML = '<option value="">Seleccione una celda...</option>';
    bd.celdas.filter(c => c.estado === 'LIBRE').forEach(c => {
        select.innerHTML += `<option value="${c.id}">Celda ${c.id}</option>`;
    });
}

// --- MÓDULO: ENTRADAS Y SALIDAS ---
document.getElementById('form-entrada').addEventListener('submit', function(e) {
    e.preventDefault();
    const placa = document.getElementById('placa').value.toUpperCase();
    const idCelda = document.getElementById('celda').value;
    const novedad = document.getElementById('novedad').value;

    const vehiculo = bd.vehiculos.find(v => v.placa === placa);
    if (!vehiculo) {
        return mostrarMensaje('Error: Vehículo no registrado en el sistema.', 'error');
    }
    const usuario = bd.usuarios.find(u => u.doc === vehiculo.doc_usuario);
    
    // Validación de Integración: ¿Está al día con los pagos?
    if (usuario.estado !== 'ACTIVO' || new Date(usuario.fechaVencimiento) < new Date()) {
        usuario.estado = 'VENCIDO'; // Asegura la actualización visual
        renderizarUsuarios();
        return mostrarMensaje('Error: Mensualidad VENCIDA. Diríjase a Facturación.', 'error');
    }

    bd.movimientos.push({ placa, idCelda, hora: new Date().toLocaleTimeString(), novedad });
    bd.celdas.find(c => c.id === idCelda).estado = 'OCUPADA';
    
    mostrarMensaje('Entrada registrada exitosamente.', 'exito');
    this.reset();
    actualizarVistasCeldas();
    renderizarMovimientos();
});

function registrarSalida(placa, idCelda) {
    bd.movimientos = bd.movimientos.filter(m => m.placa !== placa);
    bd.celdas.find(c => c.id === idCelda).estado = 'LIBRE';
    mostrarMensaje(`Salida del vehículo ${placa} registrada.`, 'exito');
    actualizarVistasCeldas();
    renderizarMovimientos();
}

function renderizarMovimientos() {
    const tbody = document.getElementById('lista-vehiculos');
    tbody.innerHTML = '';
    bd.movimientos.forEach(m => {
        tbody.innerHTML += `
            <tr>
                <td><strong>${m.placa}</strong></td><td>${m.idCelda}</td><td>${m.hora}</td>
                <td><button class="btn-danger" onclick="registrarSalida('${m.placa}', '${m.idCelda}')">Salida</button></td>
            </tr>`;
    });
}

// --- MÓDULO: PAGOS Y FACTURACIÓN (NUEVO) ---
let clientePagoActual = null;

function buscarClientePago() {
    const placaBuscada = document.getElementById('buscar-pago').value.toUpperCase();
    const vehiculo = bd.vehiculos.find(v => v.placa === placaBuscada);
    
    if (!vehiculo) return mostrarMensaje('Placa no encontrada.', 'error');
    
    const usuario = bd.usuarios.find(u => u.doc === vehiculo.doc_usuario);
    clientePagoActual = { usuario, vehiculo };

    document.getElementById('pago-nombre').textContent = usuario.nombre;
    document.getElementById('pago-placa').textContent = vehiculo.placa;
    document.getElementById('pago-doc').textContent = usuario.doc;
    document.getElementById('pago-vence').textContent = usuario.fechaVencimiento;
    
    const spanEstado = document.getElementById('pago-estado');
    spanEstado.textContent = usuario.estado;
    spanEstado.className = `etiqueta ${usuario.estado === 'ACTIVO' ? 'activo' : 'vencido'}`;

    document.getElementById('tarjeta-cliente-pago').classList.remove('oculto');
}

function procesarPago() {
    if (!clientePagoActual) return;
    
    const valor = document.getElementById('pago-valor').value;
    const usuario = clientePagoActual.usuario;
    const placa = clientePagoActual.vehiculo.placa;

    // Calcular nueva vigencia (suma 1 mes)
    let fecha = new Date(usuario.fechaVencimiento);
    if (fecha < new Date()) fecha = new Date(); // Si estaba vencido, empieza desde hoy
    fecha.setMonth(fecha.getMonth() + 1);
    
    usuario.fechaVencimiento = fecha.toISOString().split('T')[0];
    usuario.estado = 'ACTIVO'; // Se activa al pagar

    // Guardar transacción
    const transaccion = {
        id: 'TXN-' + Math.floor(Math.random() * 10000),
        fecha: new Date().toLocaleString(),
        placa: placa,
        valor: valor,
        estado: 'APROBADA'
    };
    bd.transacciones.push(transaccion);

    mostrarMensaje('Pago procesado correctamente.', 'exito');
    document.getElementById('tarjeta-cliente-pago').classList.add('oculto');
    document.getElementById('buscar-pago').value = '';
    
    renderizarUsuarios();
    renderizarHistorialPagos();
    generarComprobante(transaccion, usuario);
}

function generarComprobante(txn, usuario) {
    const body = document.getElementById('recibo-body');
    body.innerHTML = `
        <p><strong>ID Transacción:</strong> <span>${txn.id}</span></p>
        <p><strong>Fecha:</strong> <span>${txn.fecha.split(',')[0]}</span></p>
        <p><strong>Cliente:</strong> <span>${usuario.nombre}</span></p>
        <p><strong>Placa:</strong> <span>${txn.placa}</span></p>
        <hr>
        <p><strong>TOTAL PAGADO:</strong> <span>$${txn.valor}</span></p>
        <div class="recibo-alerta">Nueva vigencia: <br>${usuario.fechaVencimiento}</div>
    `;
    document.getElementById('modal-recibo').classList.remove('oculto');
}

function cerrarRecibo() { document.getElementById('modal-recibo').classList.add('oculto'); }

function renderizarHistorialPagos() {
    const tbody = document.getElementById('lista-transacciones');
    tbody.innerHTML = '';
    bd.transacciones.forEach(t => {
        const color = t.estado === 'APROBADA' ? 'green' : 'red';
        const btnAnular = t.estado === 'APROBADA' 
            ? `<button class="btn-danger" onclick="anularPago('${t.id}', '${t.placa}')">Anular</button>` 
            : `<small>Anulada</small>`;

        tbody.innerHTML += `
            <tr>
                <td>${t.id}</td><td>${t.fecha.split(',')[0]}</td><td><strong>${t.placa}</strong></td>
                <td>$${t.valor}</td><td style="color:${color}; font-weight:bold;">${t.estado}</td>
                <td>${btnAnular}</td>
            </tr>`;
    });
}

function anularPago(idTxn, placa) {
    const motivo = prompt("Administrador: Motivo de la anulación:");
    if (!motivo) return mostrarMensaje('Anulación cancelada.', 'error');

    const txn = bd.transacciones.find(t => t.id === idTxn);
    txn.estado = 'ANULADA';

    // Se revoca el estado del usuario
    const vehiculo = bd.vehiculos.find(v => v.placa === placa);
    const usuario = bd.usuarios.find(u => u.doc === vehiculo.doc_usuario);
    usuario.estado = 'VENCIDO';
    usuario.fechaVencimiento = new Date().toISOString().split('T')[0];

    mostrarMensaje(`Transacción anulada.`, 'exito');
    renderizarHistorialPagos();
    renderizarUsuarios();
}

// --- INICIALIZACIÓN ---
actualizarVistasCeldas();
renderizarMovimientos();
renderizarHistorialPagos();

// TUS DATOS DE PRUEBA ORIGINALES, AHORA CON FECHA DE VENCIMIENTO SIMULADA (Vencido)
bd.usuarios.push({ doc: "1035", nombre: "Usuario Prueba", telefono: "300", estado: 'VENCIDO', fechaVencimiento: '2023-01-01' });
bd.vehiculos.push({ placa: "ABC123", doc_usuario: "1035" });
bd.vehiculos.push({ placa: "FCY411", doc_usuario: "1035" });
renderizarUsuarios();