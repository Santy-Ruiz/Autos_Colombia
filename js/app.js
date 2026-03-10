const bd = {
    usuarios: [], // { doc, nombre, telefono, estado: 'ACTIVO' | 'INACTIVO' }
    vehiculos: [], // { placa, doc_usuario }
    celdas: [
        { id: 'A1', estado: 'LIBRE' }, { id: 'A2', estado: 'LIBRE' },
        { id: 'B1', estado: 'LIBRE' }, { id: 'B2', estado: 'MANTENIMIENTO' }
    ],
    movimientos: []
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

// --- MÓDULO: GESTIÓN DE USUARIOS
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

    bd.usuarios.push({ doc, nombre, telefono: tel, estado: 'ACTIVO' });
    bd.vehiculos.push({ placa, doc_usuario: doc }); // Asociación obligatoria
    
    mostrarMensaje('Usuario y vehículo registrados con éxito.', 'exito');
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
        const vehiculo = bd.vehiculos.find(v => v.doc_usuario === u.doc);
        const btnClass = u.estado === 'ACTIVO' ? 'btn-danger' : 'btn-warning';
        const btnText = u.estado === 'ACTIVO' ? 'Inactivar' : 'Activar';
        
        tbody.innerHTML += `
            <tr>
                <td>${u.doc}</td><td>${u.nombre}</td><td>${vehiculo ? vehiculo.placa : 'N/A'}</td>
                <td><strong>${u.estado}</strong></td>
                <td><button class="${btnClass}" onclick="alternarEstadoUsuario('${u.doc}')">${btnText}</button></td>
            </tr>`;
    });
}

// --- MÓDULO: GESTIÓN DE CELDAS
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
    // 1. Actualizar Dashboard Visual (Grid)
    const grid = document.getElementById('grid-celdas');
    grid.innerHTML = '';
    bd.celdas.forEach(c => {
        const div = document.createElement('div');
        div.className = `celda-item estado-${c.estado}`;
        div.innerHTML = `${c.id}<br><small>${c.estado}</small>`;
        div.onclick = () => alternarMantenimiento(c.id);
        grid.appendChild(div);
    });

    // 2. Actualizar Select de Entrada (Solo Libres)
    const select = document.getElementById('celda');
    select.innerHTML = '<option value="">Seleccione una celda...</option>';
    bd.celdas.filter(c => c.estado === 'LIBRE').forEach(c => {
        select.innerHTML += `<option value="${c.id}">Celda ${c.id}</option>`;
    });
}

// --- MÓDULO: OPERACIÓN DE ENTRADAS Y SALIDAS (ACTUALIZADO) ---
document.getElementById('form-entrada').addEventListener('submit', function(e) {
    e.preventDefault();
    const placa = document.getElementById('placa').value.toUpperCase();
    const idCelda = document.getElementById('celda').value;
    const novedad = document.getElementById('novedad').value;

    // Validación integrada: ¿Existe el vehículo y su dueño está ACTIVO?
    const vehiculo = bd.vehiculos.find(v => v.placa === placa);
    if (!vehiculo) {
        mostrarMensaje('Error: Vehículo no registrado en el sistema.', 'error');
        return;
    }
    const usuario = bd.usuarios.find(u => u.doc === vehiculo.doc_usuario);
    if (usuario.estado !== 'ACTIVO') {
        mostrarMensaje('Error: El usuario asociado está inactivo (Mensualidad pendiente).', 'error');
        return;
    }

    // Registrar Entrada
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

// --- INICIALIZACIÓN ---
actualizarVistasCeldas();
renderizarUsuarios();
renderizarMovimientos();

bd.usuarios.push({ doc: "1035", nombre: "Usuario Prueba", telefono: "300", estado: 'ACTIVO' });
bd.vehiculos.push({ placa: "ABC123", doc_usuario: "1035" });
bd.vehiculos.push({ placa: "FCY411", doc_usuario: "1035" });
renderizarUsuarios();