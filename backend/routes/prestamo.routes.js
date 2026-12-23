import { Router } from 'express';
import * as controlador from '../controllers/prestamo.controller.js';
import { prestamoSchema } from '../schemas/biblioteca.schema.js';
import { validar, validarId } from './validacion.js';

const router = Router();
router.param('id', validarId);
router.get('/', controlador.listar);
router.post('/', validar(prestamoSchema), controlador.registrar);
router.patch('/:id/devolucion', controlador.devolver);

export default router;
