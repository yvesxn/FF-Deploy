import express from "express";
import autenticar from "../middlewares/authMiddleware.js";
import {
    listarCategorias,
    listarMarcas,
    cadastrarCategoria,
    cadastrarMarca
} from "../controllers/catalogoController.js";
import {
    editarCategoria,
    excluirCategoria,
    editarMarca,
    excluirMarca
} from "../controllers/catalogoController.js";

const router = express.Router();

router.get("/categorias", listarCategorias);
router.post("/categorias", autenticar, cadastrarCategoria);
router.get("/marcas", listarMarcas);
router.post("/marcas", autenticar, cadastrarMarca);

// Edição e exclusão (requerem token)
router.put("/categorias/:id", autenticar, editarCategoria);
router.delete("/categorias/:id", autenticar, excluirCategoria);
router.put("/marcas/:id", autenticar, editarMarca);
router.delete("/marcas/:id", autenticar, excluirMarca);

export default router;
