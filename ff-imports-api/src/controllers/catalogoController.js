import {
    listarCategorias as buscarCategorias,
    listarMarcas as buscarMarcas,
    cadastrarCategoria as criarCategoria,
    cadastrarMarca as criarMarca
} from "../services/catalogoServices.js";
import {
    editarCategoria as atualizarCategoria,
    excluirCategoria as removerCategoria,
    editarMarca as atualizarMarca,
    excluirMarca as removerMarca
} from "../services/catalogoServices.js";

function validarNome(nome) {
    return typeof nome === "string" && nome.trim() !== "" && nome.trim().length <= 100;
}

async function listarCategorias(req, res) {
    try {
        const categorias = await buscarCategorias();
        return res.status(200).json(categorias);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao listar categorias"
        });
    }
}

async function listarMarcas(req, res) {
    try {
        const marcas = await buscarMarcas();
        return res.status(200).json(marcas);
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao listar marcas"
        });
    }
}

async function cadastrarCategoria(req, res) {
    const { nome, descricao } = req.body ?? {};

    if (!validarNome(nome) || (descricao !== undefined && descricao !== null && typeof descricao !== "string")) {
        return res.status(400).json({
            mensagem: "Informe um nome válido e uma descrição em texto"
        });
    }

    try {
        const categoria = await criarCategoria(nome.trim(), descricao?.trim() || null);
        return res.status(201).json({
            mensagem: "Categoria cadastrada com sucesso",
            categoria
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                mensagem: "Já existe uma categoria com esse nome"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao cadastrar categoria"
        });
    }
}

async function cadastrarMarca(req, res) {
    const { nome } = req.body ?? {};

    if (!validarNome(nome)) {
        return res.status(400).json({
            mensagem: "Informe um nome válido para a marca"
        });
    }

    try {
        const marca = await criarMarca(nome.trim());
        return res.status(201).json({
            mensagem: "Marca cadastrada com sucesso",
            marca
        });
    } catch (error) {
        if (error.code === "P2002") {
            return res.status(409).json({
                mensagem: "Já existe uma marca com esse nome"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao cadastrar marca"
        });
    }
}

export {
    listarCategorias,
    listarMarcas,
    cadastrarCategoria,
    cadastrarMarca
};

// ================= EDIÇÃO E EXCLUSÃO DE CATEGORIAS E MARCAS =================

function obterIdValido(valor) {
    const id = Number(valor);
    return Number.isInteger(id) && id > 0 ? id : null;
}

// Monta a mensagem de bloqueio quando ainda há produtos usando o item
function mensagemProdutosVinculados(tipo, total) {
    const textoProdutos = total === 1 ? "1 produto vinculado" : `${total} produtos vinculados`;

    return `Não é possível excluir: existe${total === 1 ? "" : "m"} ${textoProdutos} a esta ${tipo} ` +
        "(incluindo produtos na lixeira). Altere ou exclua esses produtos antes.";
}

async function editarCategoria(req, res) {
    const id_categoria = obterIdValido(req.params.id);

    if (!id_categoria) {
        return res.status(400).json({
            mensagem: "ID da categoria inválido"
        });
    }

    const { nome, descricao } = req.body ?? {};

    if (nome === undefined && descricao === undefined) {
        return res.status(400).json({
            mensagem: "Informe ao menos um campo para atualizar"
        });
    }

    if (
        (nome !== undefined && !validarNome(nome)) ||
        (descricao !== undefined && descricao !== null && typeof descricao !== "string")
    ) {
        return res.status(400).json({
            mensagem: "Informe um nome válido e uma descrição em texto"
        });
    }

    try {
        const categoria = await atualizarCategoria(id_categoria, {
            nome: nome !== undefined ? nome.trim() : undefined,
            descricao: descricao !== undefined ? (descricao?.trim() || null) : undefined
        });

        return res.status(200).json({
            mensagem: "Categoria atualizada com sucesso",
            categoria
        });
    } catch (error) {
        if (error.message === "Categoria não encontrada") {
            return res.status(404).json({
                mensagem: error.message
            });
        }

        if (error.code === "P2002") {
            return res.status(409).json({
                mensagem: "Já existe uma categoria com esse nome"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao atualizar categoria"
        });
    }
}

async function excluirCategoria(req, res) {
    const id_categoria = obterIdValido(req.params.id);

    if (!id_categoria) {
        return res.status(400).json({
            mensagem: "ID da categoria inválido"
        });
    }

    try {
        const categoria = await removerCategoria(id_categoria);

        return res.status(200).json({
            mensagem: "Categoria excluída com sucesso",
            categoria
        });
    } catch (error) {
        if (error.message === "Categoria não encontrada") {
            return res.status(404).json({
                mensagem: error.message
            });
        }

        if (error.message === "Categoria possui produtos vinculados") {
            return res.status(409).json({
                mensagem: mensagemProdutosVinculados("categoria", error.totalProdutos)
            });
        }

        // P2003: um produto foi vinculado entre a verificação e a exclusão
        if (error.code === "P2003") {
            return res.status(409).json({
                mensagem: "Não é possível excluir: existem produtos vinculados a esta categoria"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao excluir categoria"
        });
    }
}

async function editarMarca(req, res) {
    const id_marca = obterIdValido(req.params.id);

    if (!id_marca) {
        return res.status(400).json({
            mensagem: "ID da marca inválido"
        });
    }

    const { nome } = req.body ?? {};

    if (!validarNome(nome)) {
        return res.status(400).json({
            mensagem: "Informe um nome válido para a marca"
        });
    }

    try {
        const marca = await atualizarMarca(id_marca, {
            nome: nome.trim()
        });

        return res.status(200).json({
            mensagem: "Marca atualizada com sucesso",
            marca
        });
    } catch (error) {
        if (error.message === "Marca não encontrada") {
            return res.status(404).json({
                mensagem: error.message
            });
        }

        if (error.code === "P2002") {
            return res.status(409).json({
                mensagem: "Já existe uma marca com esse nome"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao atualizar marca"
        });
    }
}

async function excluirMarca(req, res) {
    const id_marca = obterIdValido(req.params.id);

    if (!id_marca) {
        return res.status(400).json({
            mensagem: "ID da marca inválido"
        });
    }

    try {
        const marca = await removerMarca(id_marca);

        return res.status(200).json({
            mensagem: "Marca excluída com sucesso",
            marca
        });
    } catch (error) {
        if (error.message === "Marca não encontrada") {
            return res.status(404).json({
                mensagem: error.message
            });
        }

        if (error.message === "Marca possui produtos vinculados") {
            return res.status(409).json({
                mensagem: mensagemProdutosVinculados("marca", error.totalProdutos)
            });
        }

        if (error.code === "P2003") {
            return res.status(409).json({
                mensagem: "Não é possível excluir: existem produtos vinculados a esta marca"
            });
        }

        console.error(error);
        return res.status(500).json({
            mensagem: "Erro ao excluir marca"
        });
    }
}

export {
    editarCategoria,
    excluirCategoria,
    editarMarca,
    excluirMarca
};
