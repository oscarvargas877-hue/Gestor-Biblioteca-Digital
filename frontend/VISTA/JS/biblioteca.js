import { libroSchema, prestamoSchema } from '/schemas/biblioteca.schema.js';

const $ = id => document.getElementById(id);
let libros = [];
let prestamos = [];
let vista = 'inicio';
let libroEditando = null;
let libroPrestamo = null;
let accionConfirmada;
let tiempoMensaje;

const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, letra => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[letra]));

const formatoFecha = valor => valor
    ? new Date(valor.replace(' ', 'T')).toLocaleDateString('es-EC', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Pendiente';

async function api(ruta, metodo = 'GET', datos) {
    const respuesta = await fetch('/api/' + ruta, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: datos ? JSON.stringify(datos) : undefined
    });
    if (respuesta.status === 204) return;
    const json = await respuesta.json();
    if (!respuesta.ok) throw new Error(json.error || 'Error de comunicación.');
    return json.data;
}

function cerrarMensaje() {
    clearTimeout(tiempoMensaje);
    const aviso = $('mensaje');
    if (typeof aviso.hidePopover === 'function' && aviso.matches(':popover-open')) {
        aviso.hidePopover();
    }
    aviso.hidden = true;
}

function mensaje(texto, error = false) {
    const aviso = $('mensaje');
    cerrarMensaje();

    // Mantener la notificación por encima de cualquier formulario abierto.
    const contenedor = document.querySelector('dialog[open]') || document.body;
    contenedor.appendChild(aviso);
    aviso.classList.toggle('error', error);
    $('mensaje-icono').textContent = error ? '!' : '✓';
    $('mensaje-contenido').setAttribute('role', error ? 'alert' : 'status');
    $('mensaje-titulo').textContent = '';
    $('mensaje-texto').textContent = '';
    aviso.hidden = false;
    if (typeof aviso.showPopover === 'function') aviso.showPopover();
    $('mensaje-titulo').textContent = error ? 'Atención' : 'Operación exitosa';
    $('mensaje-texto').textContent = texto;

    if (!error) tiempoMensaje = setTimeout(cerrarMensaje, 5500);
}

function dibujarResumen() {
    const disponibles = libros.filter(libro => libro.disponible).length;
    const activos = prestamos.filter(prestamo => !prestamo.fecha_devolucion).length;
    const porcentaje = libros.length ? Math.round(disponibles * 100 / libros.length) : 0;
    $('total').textContent = libros.length;
    $('disponibles').textContent = disponibles;
    $('prestados').textContent = activos;
    $('devueltos').textContent = prestamos.length - activos;
    $('nav-contador').textContent = activos;
    $('porcentaje').textContent = porcentaje + '%';
    $('leyenda-disponibles').textContent = disponibles;
    $('leyenda-prestados').textContent = libros.length - disponibles;
    $('anillo').style.background = 'conic-gradient(#43bc9d ' + porcentaje + '%, #eea0aa 0)';

    const movimientos = [...prestamos].sort((a, b) =>
        (b.fecha_devolucion || b.fecha_prestamo).localeCompare(a.fecha_devolucion || a.fecha_prestamo));
    $('actividad').innerHTML = movimientos.slice(0, 3).map(p => '<div class="movimiento">'
        + '<span class="movimiento-icon">' + (p.fecha_devolucion ? '↶' : '↗') + '</span><div><strong>'
        + escapar(p.titulo) + '</strong><small>' + (p.fecha_devolucion ? 'Devuelto' : 'Prestado')
        + ' · ' + escapar(formatoFecha(p.fecha_devolucion || p.fecha_prestamo)) + '</small></div></div>').join('')
        || '<div class="vacio">Los préstamos aparecerán aquí.</div>';
}

function dibujarLibros() {
    const texto = $('buscar').value.trim().toLowerCase();
    const estado = $('estado').value;
    const filtrados = libros.filter(libro => {
        const coincide = [libro.titulo, libro.autor, libro.isbn, libro.categoria]
            .some(valor => String(valor).toLowerCase().includes(texto));
        const estadoValido = estado === 'todos'
            || (estado === 'disponibles' && libro.disponible)
            || (estado === 'prestados' && !libro.disponible);
        return coincide && estadoValido;
    });
    $('conteo').textContent = libros.length + (libros.length === 1 ? ' libro' : ' libros');
    $('resultado-libros').textContent = 'Mostrando ' + filtrados.length + ' de ' + libros.length
        + (libros.length === 1 ? ' libro' : ' libros');
    $('tabla-libros').innerHTML = filtrados.map(libro => {
        const id = libro.PK_id_libro;
        const prestamo = prestamos.find(p => p.FK_id_libro === id && !p.fecha_devolucion);
        const estadoLibro = libro.disponible ? 'disponible' : 'prestado';
        const operacion = libro.disponible
            ? '<button class="accion prestar" data-accion="prestar" data-id="' + id + '">Prestar</button>'
            : '<button class="accion devolver" data-accion="devolver" data-id="' + (prestamo?.PK_id_prestamo || 0) + '"' + (prestamo ? '' : ' disabled') + '>Devolver</button>';
        return '<tr><td><div class="libro-celda"><span class="mini-libro libro-' + id % 4 + '">'
            + escapar(libro.titulo.charAt(0).toUpperCase()) + '</span><div><strong>'
            + escapar(libro.titulo) + '</strong><small>' + escapar(libro.autor) + '</small></div></div></td><td>'
            + escapar(libro.categoria) + '</td><td>' + escapar(libro.anio) + '</td><td><span class="estado '
            + estadoLibro + '">' + (libro.disponible ? 'Disponible' : 'Prestado') + '</span></td><td><div class="acciones">'
            + operacion + '<button class="accion" data-accion="editar" data-id="' + id + '" title="Editar" aria-label="Editar libro">✎</button>'
            + '<button class="accion eliminar" data-accion="eliminar" data-id="' + id + '" title="Eliminar" aria-label="Eliminar libro"'
            + (libro.disponible ? '' : ' disabled') + '>×</button></div></td></tr>';
    }).join('') || '<tr><td colspan="5" class="vacio">No se encontraron libros.</td></tr>';
}

function dibujarPrestamos() {
    const filas = vista === 'historial' ? prestamos : prestamos.filter(p => !p.fecha_devolucion);
    $('conteo-prestamos').textContent = filas.length + (filas.length === 1 ? ' préstamo' : ' préstamos');
    $('tabla-prestamos').innerHTML = filas.map(p => '<tr><td><strong>' + escapar(p.titulo)
        + '</strong></td><td>' + escapar(p.lector) + '</td><td>' + escapar(formatoFecha(p.fecha_prestamo))
        + '</td><td>' + escapar(formatoFecha(p.fecha_devolucion)) + '</td><td>'
        + (p.fecha_devolucion ? '<span class="estado disponible">Devuelto</span>'
            : '<button class="accion devolver" data-accion="devolver" data-id="' + p.PK_id_prestamo + '">Registrar devolución</button>')
        + '</td></tr>').join('') || '<tr><td colspan="5" class="vacio">No hay préstamos para mostrar.</td></tr>';
}

async function cargar() {
    try {
        [libros, prestamos] = await Promise.all([api('libros'), api('prestamos?historial=true')]);
        $('conexion').textContent = 'MySQL conectado';
        dibujarResumen();
        dibujarLibros();
        dibujarPrestamos();
    } catch (error) {
        $('conexion').textContent = 'Sin conexión';
        mensaje(error.message, true);
    }
}

const vistas = {
    inicio: ['Panel general', 'Administra tus libros y controla cada préstamo desde un solo lugar.'],
    libros: ['Catálogo de libros', 'Registra, edita, busca y presta los libros de la colección.'],
    prestamos: ['Préstamos activos', 'Consulta los libros prestados y registra su devolución.'],
    historial: ['Historial de préstamos', 'Revisa los préstamos activos y las devoluciones registradas.']
};

function cambiarVista(nueva) {
    vista = nueva;
    $('titulo-vista').textContent = vistas[vista][0];
    $('ubicacion').textContent = vistas[vista][0];
    $('subtitulo-vista').textContent = vistas[vista][1];
    $('resumen').hidden = vista !== 'inicio';
    $('paneles').hidden = !['inicio', 'libros'].includes(vista);
    $('seccion-indicadores').hidden = vista !== 'inicio';
    $('paneles').classList.toggle('completo', vista === 'libros');
    $('seccion-prestamos').hidden = !['prestamos', 'historial'].includes(vista);
    $('titulo-prestamos').textContent = vista === 'historial' ? 'Historial completo' : 'Préstamos activos';
    $('detalle-prestamos').textContent = vista === 'historial' ? 'Consulta los movimientos de la biblioteca.' : 'Registra devoluciones y consulta los lectores.';
    $('nuevo-libro').hidden = !['inicio', 'libros'].includes(vista);
    document.querySelectorAll('.nav-link').forEach(boton => boton.classList.toggle('activo', boton.dataset.vista === vista));
    dibujarPrestamos();
}

async function abrirLibro(id = null) {
    const formulario = $('form-libro');
    formulario.reset();
    cerrarMensaje();
    libroEditando = id;
    $('titulo-form-libro').textContent = id ? 'Editar libro' : 'Registrar libro';
    if (id) {
        const libro = await api('libros/' + id);
        for (const campo of ['titulo','autor','categoria','anio','isbn']) {
            formulario.elements[campo].value = libro[campo];
        }
    }
    $('dialog-libro').showModal();
}

function abrirPrestamo(id) {
    libroPrestamo = id;
    $('form-prestamo').reset();
    cerrarMensaje();
    $('libro-prestamo').textContent = libros.find(libro => libro.PK_id_libro === id).titulo;
    $('dialog-prestamo').showModal();
}

function confirmar(titulo, texto, accion) {
    cerrarMensaje();
    $('confirmar-titulo').textContent = titulo;
    $('confirmar-texto').textContent = texto;
    accionConfirmada = accion;
    $('dialog-confirmar').showModal();
}

async function guardarFormulario(evento, schema, datos, dialogId, guardar) {
    evento.preventDefault();
    const validacion = schema.safeParse(datos);
    const boton = evento.currentTarget.querySelector('[type="submit"]');
    if (!validacion.success) {
        const problema = validacion.error.issues[0];
        evento.currentTarget.elements[problema.path[0]]?.focus();
        mensaje(problema.message, true);
        return;
    }
    boton.disabled = true;
    cerrarMensaje();
    try {
        const texto = await guardar(validacion.data);
        $(dialogId).close();
        mensaje(texto);
        await cargar();
    } catch (error) {
        mensaje(error.message, true);
    } finally {
        boton.disabled = false;
    }
}

$('form-libro').addEventListener('submit', evento => {
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    guardarFormulario(evento, libroSchema, datos, 'dialog-libro', async libro => {
        await api(libroEditando ? 'libros/' + libroEditando : 'libros', libroEditando ? 'PUT' : 'POST', libro);
        return libroEditando ? 'Libro actualizado correctamente.' : 'Libro registrado correctamente.';
    });
});

$('form-prestamo').addEventListener('submit', evento => {
    const datos = { FK_id_libro: libroPrestamo, lector: new FormData(evento.currentTarget).get('lector') };
    guardarFormulario(evento, prestamoSchema, datos, 'dialog-prestamo', async prestamo => {
        await api('prestamos', 'POST', prestamo);
        return 'Préstamo registrado. El libro ahora está prestado.';
    });
});

$('confirmar-accion').addEventListener('click', async () => {
    const boton = $('confirmar-accion');
    boton.disabled = true;
    try {
        const texto = await accionConfirmada();
        $('dialog-confirmar').close();
        mensaje(texto);
        await cargar();
    } catch (error) {
        $('dialog-confirmar').close();
        mensaje(error.message, true);
        await cargar();
    } finally {
        boton.disabled = false;
    }
});

document.addEventListener('click', async evento => {
    const boton = evento.target.closest('[data-vista], [data-cerrar], [data-accion]');
    if (!boton) return;
    if (boton.dataset.vista) {
        evento.preventDefault();
        cambiarVista(boton.dataset.vista);
    }
    if (boton.dataset.cerrar) $(boton.dataset.cerrar).close();
    const id = Number(boton.dataset.id);
    try {
        switch (boton.dataset.accion) {
            case 'editar': await abrirLibro(id); break;
            case 'prestar': abrirPrestamo(id); break;
            case 'eliminar':
                confirmar('Eliminar libro', '¿Deseas retirar el libro del catálogo?', async () => {
                    await api('libros/' + id, 'DELETE');
                    return 'Libro eliminado correctamente.';
                });
                break;
            case 'devolver':
                confirmar('Registrar devolución', 'El libro volverá a estar disponible para nuevos préstamos.', async () => {
                    await api('prestamos/' + id + '/devolucion', 'PATCH');
                    return 'Devolución registrada. El libro ya está disponible.';
                });
                break;
        }
    } catch (error) {
        mensaje(error.message, true);
    }
});

$('nuevo-libro').addEventListener('click', () => abrirLibro());
$('mensaje-cerrar').addEventListener('click', cerrarMensaje);
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('close', () => {
    if ($('mensaje').parentElement === dialog) cerrarMensaje();
}));
$('buscar').addEventListener('input', dibujarLibros);
$('estado').addEventListener('change', dibujarLibros);
$('fecha-actual').textContent = new Date().toLocaleDateString('es-EC', { day:'numeric', month:'long', year:'numeric' });
cargar();
