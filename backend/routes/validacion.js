import { idSchema } from '../schemas/biblioteca.schema.js';

export const validar = schema => (req, res, next) => {
    const resultado = schema.safeParse(req.body);
    if (!resultado.success) {
        return res.status(400).json({ error: resultado.error.issues[0].message });
    }
    req.body = resultado.data;
    next();
};

export function validarId(req, res, next, id) {
    if (!idSchema.safeParse(id).success) {
        return res.status(400).json({ error: 'El ID debe ser un entero positivo.' });
    }
    next();
}
