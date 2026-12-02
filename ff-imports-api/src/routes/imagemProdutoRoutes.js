import express from "express";

import upload from "../middlewares/uploadMiddleware.js";

import {
    validarConteudoImagem
} from "../middlewares/uploadMiddleware.js";

import autenticar from "../middlewares/authMiddleware.js";

import {
    cadastrarImagem,
    listarImagensProduto,
    definirImagemPrincipal,
    substituirImagemProduto,
    excluirImagemProdutoController
} from "../controllers/imagemProdutoController.js";

const router = express.Router();

router.post(
    "/:id/imagens",
    autenticar,
    upload.single("imagem"),
    validarConteudoImagem,
    cadastrarImagem
);

router.get(
    "/:id/imagens",
    listarImagensProduto
)

router.patch(
    "/:id/imagens/:idImagem/principal",
    autenticar,
    definirImagemPrincipal
);

router.put(
    "/:id/imagens/:idImagem",
    autenticar,
    upload.single("imagem"),
    validarConteudoImagem,
    substituirImagemProduto
);

router.delete(
    "/:id/imagens/:idImagem",
    autenticar,
    excluirImagemProdutoController
);

export default router;