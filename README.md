# Gestor de Biblioteca Digital

Aplicación web para administrar el catálogo y los préstamos de una biblioteca pequeña. Permite registrar, consultar, editar, buscar y eliminar libros, prestar ejemplares disponibles y registrar devoluciones. El panel muestra indicadores de disponibilidad y el historial de movimientos.

**Autor:** Oscar Vargas

## Tecnologías

- Node.js y Express (API REST).
- MySQL (base de datos relacional).
- HTML, CSS y JavaScript (interfaz y comunicación con `fetch()`).
- Zod (validación de formularios y datos recibidos por la API).

## Estructura MVC

```text
gestorDeBiliotecaDigital/
├── backend/
│   ├── config/            Conexión a MySQL
│   ├── models/            Modelo: consultas y procedimientos almacenados
│   ├── controllers/       Controlador: solicitudes y respuestas HTTP
│   ├── routes/            Rutas de la API REST
│   ├── schemas/           Validaciones de Zod
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── VISTA/             Vista HTML y JavaScript
│   └── PUBLIC/CSS/        Estilos
├── database/schema.sql    Tablas, datos de ejemplo y objetos SQL
├── scripts/               Inicialización y prueba de API
├── capturas/              Evidencias de funcionamiento
├── entregables/           Documento de reflexión, video y diapositivas
├── .env.example
└── README.md
```

## Instalación y ejecución

Requisitos: Node.js 20 o superior, npm y MySQL 8 o superior. El usuario de MySQL debe tener permisos para crear la base de datos, las tablas, las vistas, los procedimientos almacenados y los triggers.

1. Clonar el repositorio.

   ```bash
   git clone https://github.com/oscarvargas877-hue/Gestor-Biblioteca-Digital.git
   cd Gestor-Biblioteca-Digital
   npm install
   ```

2. Copiar `.env.example` a `.env` (en PowerShell, `Copy-Item .env.example .env`). Configurar el host, puerto, usuario y contraseña propios de MySQL. La aplicación usa la base `biblioteca_digital`.

3. Iniciar MySQL y crear la base con los ocho libros de ejemplo.

   ```bash
   npm run db:init
   ```

   También se puede ejecutar el archivo [database/schema.sql](database/schema.sql) desde MySQL Workbench.

4. Iniciar Express.

   ```bash
   npm start
   ```

5. Abrir [http://localhost:4000](http://localhost:4000). Si se modificó `PORT` en `.env`, usar el puerto configurado.

## Modelo de datos

| Tabla | Clave primaria | Clave foránea | Descripción |
|---|---|---|---|
| `libros` | `PK_id_libro` | — | Ficha, ISBN, año, categoría y disponibilidad del libro. |
| `prestamos` | `PK_id_prestamo` | `FK_id_libro` | Lector, fecha de préstamo y fecha de devolución. |

Relación de uno a muchos. Un libro puede tener diferentes préstamos a lo largo del tiempo, con uno activo como máximo.

### Objetos SQL

- Procedimientos almacenados: `sp_registrar_libro`, `sp_actualizar_libro`, `sp_eliminar_libro`, `sp_registrar_prestamo` y `sp_registrar_devolucion`.
- Vistas: `vw_libros`, `vw_prestamos` y `vw_prestamos_activos`.
- Triggers: inicializan la disponibilidad, validan el préstamo, cambian el estado al prestar y devolver, y protegen la fecha de devolución.
- Índices: permiten localizar títulos, estados, libros relacionados y fechas. Un índice único sobre `libro_activo` impide dos préstamos activos del mismo ejemplar.

### Reglas de negocio

1. Todo libro nuevo inicia disponible.
2. Un préstamo registra lector y fecha. MySQL bloquea el registro del libro durante la validación y actualiza su disponibilidad dentro de la misma operación.
3. Un libro prestado no se puede volver a prestar ni eliminar.
4. La devolución registra una fecha y restablece la disponibilidad.
5. La eliminación de un libro disponible es lógica. Se retira del catálogo y conserva su historial y su ISBN registrado.

## API REST

| Método | Endpoint | Resultado esperado |
|---|---|---|
| GET | `/api/libros` | 200, listado de libros |
| GET | `/api/libros/:id` | 200, consulta por ID |
| POST | `/api/libros` | 201, libro creado |
| PUT | `/api/libros/:id` | 200, libro actualizado |
| DELETE | `/api/libros/:id` | 204, libro retirado |
| GET | `/api/prestamos` | 200, préstamos activos |
| GET | `/api/prestamos?historial=true` | 200, historial completo |
| POST | `/api/prestamos` | 201, préstamo registrado |
| PATCH | `/api/prestamos/:id/devolucion` | 200, devolución registrada |

Los errores se devuelven en JSON con el campo `error`. Los códigos principales son 400 para datos inválidos, 404 para registros inexistentes, 409 para conflictos de disponibilidad o ISBN duplicados y 500 para errores internos.

Ejemplo de un cuerpo JSON para registrar un libro.

```json
{
  "titulo": "El túnel",
  "autor": "Ernesto Sabato",
  "categoria": "Novela",
  "anio": 1948,
  "isbn": "9788437600892"
}
```

Ejemplo de préstamo (usar el ID de un libro disponible).

```json
{ "FK_id_libro": 1, "lector": "Ana Pérez" }
```

## Pruebas

Con el servidor en ejecución, ejecutar en otra terminal:

```bash
node scripts/probar-api.js
```

La prueba crea un libro temporal de comprobación, verifica su consulta y edición, realiza dos solicitudes de préstamo simultáneas (201 y 409), intenta eliminarlo mientras está prestado, registra su devolución, confirma que vuelve a estar disponible y lo retira del catálogo. También comprueba que el historial se conserva.

## Capturas de funcionamiento

### Panel general

![Panel general](capturas/PANEL.png)

### Catálogo de libros

![Catálogo de libros](<capturas/CATÁLOGO LIBROS.png>)

### Registro de un nuevo libro

![Formulario de registro](<capturas/REGISTRAR LIBRO.png>)

### Préstamos activos

![Préstamo activo](<capturas/PRESTAMOS ACTIVOS.png>)

### Historial después de una devolución

![Historial de préstamos](<capturas/HISTORIAL PRESTAMOS.png>)

## Entregables

- [Preguntas de reflexión en el formato institucional](<entregables/Deber gestión biblioteca.pdf>).
- [Video explicativo del frontend y backend](<entregables/Video - Biblioteca Digital.mp4>) (3 min 21 s, con narración generada a partir de la voz autorizada de Oscar Vargas y subtítulos en español).
- [Diapositivas del video explicativo](<entregables/Diapositivas - Biblioteca Digital.pptx>) (14 diapositivas con las imágenes del video y el guion en las notas).
- [Diapositivas del video en PDF](<entregables/Diapositivas - Biblioteca Digital.pdf>).
