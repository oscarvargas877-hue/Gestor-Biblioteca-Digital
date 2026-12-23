import assert from 'node:assert/strict';

const url = process.env.API_URL || 'http://localhost:4000/api';
async function solicitud(ruta, metodo, datos, esperado) {
    const respuesta = await fetch(url + ruta, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: datos ? JSON.stringify(datos) : undefined
    });
    assert.equal(respuesta.status, esperado, metodo + ' ' + ruta);
    console.log(metodo, ruta, respuesta.status);
    return respuesta.status === 204 ? null : (await respuesta.json()).data;
}

const datos = {
    titulo: 'Libro de prueba de la API',
    autor: 'Autor de prueba',
    categoria: 'Educación',
    anio: 2024,
    isbn: String(Date.now())
};

await solicitud('/libros', 'GET', null, 200);
await solicitud('/libros', 'POST', {}, 400);
const libro = await solicitud('/libros', 'POST', datos, 201);
const id = libro.PK_id_libro;
const ruta = '/libros/' + id;
assert.equal(libro.disponible, 1);
await solicitud(ruta, 'GET', null, 200);
await solicitud(ruta, 'PUT', { ...datos, titulo: 'Libro actualizado' }, 200);
await solicitud('/prestamos', 'POST', { FK_id_libro: 2147483647, lector: 'Prueba' }, 404);
await solicitud('/prestamos', 'POST', { FK_id_libro: id, lector: '' }, 400);

// Dos solicitudes simultáneas: solo una debe conseguir el préstamo.
const solicitudes = await Promise.all(['Lector de prueba A', 'Lector de prueba B'].map(lector =>
    fetch(url + '/prestamos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ FK_id_libro: id, lector })
    })
));
assert.deepEqual(solicitudes.map(r => r.status).sort(), [201, 409]);
console.log('POST /prestamos simultáneos: 201 y 409');
const prestamo = (await solicitudes.find(r => r.status === 201).json()).data;
assert.equal((await solicitud(ruta, 'GET', null, 200)).disponible, 0);
await solicitud(ruta, 'DELETE', null, 409);
const activos = await solicitud('/prestamos', 'GET', null, 200);
assert.ok(activos.some(p => p.PK_id_prestamo === prestamo.PK_id_prestamo));
const devolucion = '/prestamos/' + prestamo.PK_id_prestamo + '/devolucion';
assert.ok((await solicitud(devolucion, 'PATCH', null, 200)).fecha_devolucion);
await solicitud(devolucion, 'PATCH', null, 409);
assert.equal((await solicitud(ruta, 'GET', null, 200)).disponible, 1);
await solicitud(ruta, 'DELETE', null, 204);
await solicitud(ruta, 'GET', null, 404);
const historial = await solicitud('/prestamos?historial=true', 'GET', null, 200);
assert.ok(historial.some(p => p.PK_id_prestamo === prestamo.PK_id_prestamo && p.fecha_devolucion));
console.log('Pruebas superadas: CRUD, disponibilidad, concurrencia y devolución.');
