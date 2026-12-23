CREATE DATABASE IF NOT EXISTS biblioteca_digital CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE biblioteca_digital;

CREATE TABLE IF NOT EXISTS libros (
    PK_id_libro INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    autor VARCHAR(120) NOT NULL,
    categoria VARCHAR(70) NOT NULL,
    anio SMALLINT UNSIGNED NOT NULL,
    isbn VARCHAR(20) NOT NULL UNIQUE,
    disponible BOOLEAN NOT NULL DEFAULT TRUE,
    eliminado BOOLEAN NOT NULL DEFAULT FALSE,
    fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_libro_titulo (titulo),
    INDEX idx_libro_estado (eliminado, disponible)
);

CREATE TABLE IF NOT EXISTS prestamos (
    PK_id_prestamo INT AUTO_INCREMENT PRIMARY KEY,
    FK_id_libro INT NOT NULL,
    lector VARCHAR(120) NOT NULL,
    fecha_prestamo DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_devolucion DATETIME NULL,
    -- MySQL admite varios NULL, pero solo un préstamo activo por libro.
    libro_activo INT GENERATED ALWAYS AS (
        CASE WHEN fecha_devolucion IS NULL THEN FK_id_libro ELSE NULL END
    ) STORED,
    CONSTRAINT FK_prestamo_libro FOREIGN KEY (FK_id_libro)
        REFERENCES libros (PK_id_libro),
    UNIQUE INDEX uq_prestamo_activo (libro_activo),
    INDEX idx_prestamo_libro (FK_id_libro, fecha_devolucion),
    INDEX idx_prestamo_fecha (fecha_prestamo)
);

CREATE OR REPLACE VIEW vw_libros AS
SELECT PK_id_libro, titulo, autor, categoria, anio, isbn, disponible, fecha_registro
FROM libros WHERE eliminado = FALSE;

CREATE OR REPLACE VIEW vw_prestamos AS
SELECT p.PK_id_prestamo, p.FK_id_libro, l.titulo, l.autor, p.lector,
       p.fecha_prestamo, p.fecha_devolucion
FROM prestamos p INNER JOIN libros l ON p.FK_id_libro = l.PK_id_libro;

CREATE OR REPLACE VIEW vw_prestamos_activos AS
SELECT * FROM vw_prestamos WHERE fecha_devolucion IS NULL;

DROP TRIGGER IF EXISTS trg_libro_nuevo;
DROP TRIGGER IF EXISTS trg_prestamo_validar;
DROP TRIGGER IF EXISTS trg_prestamo_registrado;
DROP TRIGGER IF EXISTS trg_devolucion_validar;
DROP TRIGGER IF EXISTS trg_devolucion_registrada;
DROP PROCEDURE IF EXISTS sp_registrar_libro;
DROP PROCEDURE IF EXISTS sp_actualizar_libro;
DROP PROCEDURE IF EXISTS sp_eliminar_libro;
DROP PROCEDURE IF EXISTS sp_registrar_prestamo;
DROP PROCEDURE IF EXISTS sp_registrar_devolucion;

DELIMITER $$
CREATE TRIGGER trg_libro_nuevo BEFORE INSERT ON libros
FOR EACH ROW
BEGIN
    SET NEW.disponible = TRUE;
END$$

CREATE TRIGGER trg_prestamo_validar BEFORE INSERT ON prestamos
FOR EACH ROW
BEGIN
    DECLARE v_disponible BOOLEAN DEFAULT NULL;
    SELECT disponible INTO v_disponible FROM libros
    WHERE PK_id_libro = NEW.FK_id_libro AND eliminado = FALSE FOR UPDATE;
    IF v_disponible IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Libro no encontrado';
    END IF;
    IF v_disponible = FALSE THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El libro ya está prestado';
    END IF;
    IF NEW.fecha_devolucion IS NOT NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El préstamo debe iniciar activo';
    END IF;
END$$

CREATE TRIGGER trg_prestamo_registrado AFTER INSERT ON prestamos
FOR EACH ROW
BEGIN
    UPDATE libros SET disponible = FALSE WHERE PK_id_libro = NEW.FK_id_libro;
END$$

CREATE TRIGGER trg_devolucion_validar BEFORE UPDATE ON prestamos
FOR EACH ROW
BEGIN
    IF NEW.FK_id_libro <> OLD.FK_id_libro OR NEW.fecha_prestamo <> OLD.fecha_prestamo
        OR OLD.fecha_devolucion IS NOT NULL AND NOT (NEW.fecha_devolucion <=> OLD.fecha_devolucion)
        OR NEW.fecha_devolucion < OLD.fecha_prestamo THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Devolución inválida';
    END IF;
END$$

CREATE TRIGGER trg_devolucion_registrada AFTER UPDATE ON prestamos
FOR EACH ROW
BEGIN
    IF OLD.fecha_devolucion IS NULL AND NEW.fecha_devolucion IS NOT NULL THEN
        UPDATE libros SET disponible = TRUE WHERE PK_id_libro = NEW.FK_id_libro;
    END IF;
END$$

CREATE PROCEDURE sp_registrar_libro(
    IN p_titulo VARCHAR(150), IN p_autor VARCHAR(120),
    IN p_categoria VARCHAR(70), IN p_anio SMALLINT, IN p_isbn VARCHAR(20)
)
BEGIN
    INSERT INTO libros (titulo, autor, categoria, anio, isbn)
    VALUES (p_titulo, p_autor, p_categoria, p_anio, p_isbn);
    SELECT * FROM vw_libros WHERE PK_id_libro = LAST_INSERT_ID();
END$$

CREATE PROCEDURE sp_actualizar_libro(
    IN p_id INT, IN p_titulo VARCHAR(150), IN p_autor VARCHAR(120),
    IN p_categoria VARCHAR(70), IN p_anio SMALLINT, IN p_isbn VARCHAR(20)
)
BEGIN
    UPDATE libros SET titulo = p_titulo, autor = p_autor, categoria = p_categoria,
        anio = p_anio, isbn = p_isbn
    WHERE PK_id_libro = p_id AND eliminado = FALSE;
    SELECT * FROM vw_libros WHERE PK_id_libro = p_id;
END$$

CREATE PROCEDURE sp_eliminar_libro(IN p_id INT)
BEGIN
    DECLARE v_disponible BOOLEAN DEFAULT NULL;
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;
    START TRANSACTION;
    SELECT disponible INTO v_disponible FROM libros
    WHERE PK_id_libro = p_id AND eliminado = FALSE FOR UPDATE;
    IF v_disponible IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Libro no encontrado';
    END IF;
    IF v_disponible = FALSE THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El libro tiene un préstamo activo';
    END IF;
    -- Borrado lógico, se conserva el historial de préstamos.
    UPDATE libros SET eliminado = TRUE WHERE PK_id_libro = p_id;
    COMMIT;
END$$

CREATE PROCEDURE sp_registrar_prestamo(IN p_id_libro INT, IN p_lector VARCHAR(120))
BEGIN
    -- Los triggers validan y cambian la disponibilidad en la misma operación.
    INSERT INTO prestamos (FK_id_libro, lector) VALUES (p_id_libro, p_lector);
    SELECT * FROM vw_prestamos WHERE PK_id_prestamo = LAST_INSERT_ID();
END$$

CREATE PROCEDURE sp_registrar_devolucion(IN p_id_prestamo INT)
BEGIN
    UPDATE prestamos SET fecha_devolucion = CURRENT_TIMESTAMP
    WHERE PK_id_prestamo = p_id_prestamo AND fecha_devolucion IS NULL;
    IF ROW_COUNT() = 0 THEN
        IF NOT EXISTS (SELECT 1 FROM prestamos WHERE PK_id_prestamo = p_id_prestamo) THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Préstamo no encontrado';
        END IF;
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'El préstamo ya fue devuelto';
    END IF;
    SELECT * FROM vw_prestamos WHERE PK_id_prestamo = p_id_prestamo;
END$$
DELIMITER ;

INSERT IGNORE INTO libros (titulo, autor, categoria, anio, isbn) VALUES
('Cien años de soledad', 'Gabriel García Márquez', 'Novela', 1967, '9780307474728'),
('El principito', 'Antoine de Saint-Exupéry', 'Infantil', 1943, '9780156013925'),
('Don Quijote de la Mancha', 'Miguel de Cervantes', 'Clásico', 1605, '9788491050299'),
('La casa de los espíritus', 'Isabel Allende', 'Novela', 1982, '9780525433477'),
('Fahrenheit 451', 'Ray Bradbury', 'Ciencia ficción', 1953, '9781451673319'),
('1984', 'George Orwell', 'Ciencia ficción', 1949, '9780451524935'),
('Huasipungo', 'Jorge Icaza', 'Novela', 1934, '9788491051333'),
('El arte de la guerra', 'Sun Tzu', 'Filosofía', 1990, '9781590302255');
