import { Router } from 'express';
import * as controlador from '../controllers/libro.controller.js';
import { libroSchema } from '../schemas/biblioteca.schema.js';
import { validar, validarId } from './validacion.js';

const router = Router();
router.param('id', validarId);
router.get('/', controlador.listar);
router.get('/:id', controlador.consultar);
router.post('/', validar(libroSchema), controlador.registrar);
router.put('/:id', validar(libroSchema), controlador.actualizar);
router.delete('/:id', controlador.eliminar);

export default router;
