// backend/routes/cargoRoutes.js
const express = require('express');
const router = express.Router();
const cargoController = require('./../controllers/cargoController');

// CRUD de Cargos
router.get('/abrirCrudCargo', cargoController.abrirCrudCargo);
router.get('/', cargoController.listarCargos);
router.post('/', cargoController.criarCargo);
router.get('/:id', cargoController.obterCargo);
router.put('/:id', cargoController.atualizarCargo);
router.delete('/:id', cargoController.deletarCargo);

console.log('✅ Rotas de cargo registradas com sucesso!');

module.exports = router;