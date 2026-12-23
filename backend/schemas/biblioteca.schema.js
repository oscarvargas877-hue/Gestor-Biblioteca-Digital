import { z } from 'zod';

const texto = (nombre, max) => z.string().trim()
    .min(1, nombre + ' es obligatorio.')
    .max(max, nombre + ' es demasiado largo.');

export const libroSchema = z.object({
    titulo: texto('El título', 150),
    autor: texto('El autor', 120),
    categoria: texto('La categoría', 70),
    anio: z.coerce.number().int('Ingresa un año entero.')
        .min(1, 'El año debe ser positivo.')
        .max(new Date().getFullYear(), 'El año no puede ser futuro.'),
    isbn: z.string().trim().regex(/^[0-9Xx-]{10,20}$/, 'Ingresa un ISBN válido (10 a 20 caracteres).')
});

export const idSchema = z.coerce.number().int().positive().max(2147483647);

export const prestamoSchema = z.object({
    FK_id_libro: idSchema,
    lector: texto('El nombre del lector', 120)
});
