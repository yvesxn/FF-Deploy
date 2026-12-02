import {
    cadastrarImagemProduto as criarImagem,
    listarImagensProduto as listarImagens,
    definirImagemPrincipal as definirPrincipal,
    substituirImagemProduto as substituirImagem,
    excluirImagemProduto as excluirImagem
} from "../services/imagemProdutoServices.js";

import { unlink } from "node:fs/promises";
import path from "node:path";

async function cadastrarImagem(req, res) {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({
                mensagem: "Nenhuma imagem foi enviada"
            });
        }

        const imagem = await criarImagem(id, req.file);

        return res.status(201).json({
            mensagem: "Imagem cadastrada com sucesso",
            imagem
        });

    } catch (error) {
        // Remove o arquivo caso tenha sido salvo, mas o cadastro no banco tenha falhado.
        if (req.file?.path) {
            try {
                await unlink(req.file.path);
            } catch (erroArquivo) {
                console.error("Erro ao remover arquivo:", erroArquivo);
            }
        }

        if (error.message === "Produto não encontrado") {
            return res.status(404).json({
                mensagem: error.message
            });
        }

        console.error(error);

        return res.status(500).json({
            mensagem: "Erro ao cadastrar imagem"
        });
    }
}

// Remove um arquivo físico da pasta uploads
async function removerArquivo(url) {
    if (!url) return;

    const nomeArquivo = path.basename(url);
    const caminho = path.join(
        process.cwd(),
        "uploads",
        "produtos",
        nomeArquivo
    );

    try {
        await unlink(caminho);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Erro ao remover arquivo:", error);
        }
    }
}

// Listar imagens
async function listarImagensProduto(req, res) {
    try {
        const imagens = await listarImagens(req.params.id);

        return res.status(200).json(imagens);
    } catch (error) {
        if (error.message === "Produto não encontrado") {
            return res.status(404).json({ mensagem: error.message });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao listar imagens"
        });
    }
}

// Definir imagem principal
async function definirImagemPrincipal(req, res) {
    try {
        const imagem = await definirPrincipal(
            req.params.id,
            req.params.idImagem
        );

        return res.status(200).json({
            mensagem: "Imagem principal atualizada com sucesso",
            imagem
        });
    } catch (error) {
        if (error.message.includes("Imagem não encontrada")) {
            return res.status(404).json({ mensagem: error.message });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao definir imagem principal"
        });
    }
}

// Substituir arquivo de imagem
async function substituirImagemProduto(req, res) {
    try {
        if (!req.file) {
            return res.status(400).json({
                mensagem: "Nenhuma imagem foi enviada"
            });
        }

        const resultado = await substituirImagem(
            req.params.id,
            req.params.idImagem,
            req.file
        );

        // Remove o arquivo antigo somente após atualizar o banco
        await removerArquivo(resultado.urlAntiga);

        return res.status(200).json({
            mensagem: "Imagem substituída com sucesso",
            imagem: resultado.imagemAtualizada
        });
    } catch (error) {
        if (req.file?.path) {
            await removerArquivo(
                `/uploads/produtos/${path.basename(req.file.path)}`
            );
        }

        if (error.message.includes("Imagem não encontrada")) {
            return res.status(404).json({ mensagem: error.message });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao substituir imagem"
        });
    }
}

// Excluir imagem
async function excluirImagemProdutoController(req, res) {
    try {
        const imagem = await excluirImagem(
            req.params.id,
            req.params.idImagem
        );

        await removerArquivo(imagem.url_imagem);

        return res.status(200).json({
            mensagem: "Imagem excluída com sucesso"
        });
    } catch (error) {
        if (error.message.includes("Imagem não encontrada")) {
            return res.status(404).json({ mensagem: error.message });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao excluir imagem"
        });
    }
}

export {
    cadastrarImagem,
    listarImagensProduto,
    definirImagemPrincipal,
    substituirImagemProduto,
    excluirImagemProdutoController
};