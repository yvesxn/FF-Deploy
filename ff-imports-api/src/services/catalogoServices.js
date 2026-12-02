import prisma from "../prisma.js";

async function listarCategorias() {
    return prisma.categoria.findMany({
        orderBy: {
            nome: "asc"
        }
    });
}

async function listarMarcas() {
    return prisma.marca.findMany({
        orderBy: {
            nome: "asc"
        }
    });
}

async function cadastrarCategoria(nome, descricao) {
    return prisma.categoria.create({
        data: {
            nome,
            descricao
        }
    });
}

async function cadastrarMarca(nome) {
    return prisma.marca.create({
        data: {
            nome
        }
    });
}

export {
    listarCategorias,
    listarMarcas,
    cadastrarCategoria,
    cadastrarMarca
};

// ================= EDIÇÃO E EXCLUSÃO DE CATEGORIAS E MARCAS =================

// Lança um erro quando há produtos vinculados (inclusive os que estão
// na lixeira, pois o soft delete mantém o registro no banco).
function erroProdutosVinculados(mensagem, totalProdutos) {
    const erro = new Error(mensagem);
    erro.totalProdutos = totalProdutos;
    return erro;
}

async function editarCategoria(id_categoria, dados) {
    const categoria = await prisma.categoria.findUnique({
        where: { id_categoria }
    });

    if (!categoria) {
        throw new Error("Categoria não encontrada");
    }

    // Só altera os campos enviados
    const dadosAtualizacao = {};

    if (dados.nome !== undefined) dadosAtualizacao.nome = dados.nome;
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao;

    return prisma.categoria.update({
        where: { id_categoria },
        data: dadosAtualizacao
    });
}

async function excluirCategoria(id_categoria) {
    const categoria = await prisma.categoria.findUnique({
        where: { id_categoria }
    });

    if (!categoria) {
        throw new Error("Categoria não encontrada");
    }

    const totalProdutos = await prisma.produto.count({
        where: { id_categoria }
    });

    if (totalProdutos > 0) {
        throw erroProdutosVinculados("Categoria possui produtos vinculados", totalProdutos);
    }

    await prisma.categoria.delete({
        where: { id_categoria }
    });

    return categoria;
}

async function editarMarca(id_marca, dados) {
    const marca = await prisma.marca.findUnique({
        where: { id_marca }
    });

    if (!marca) {
        throw new Error("Marca não encontrada");
    }

    return prisma.marca.update({
        where: { id_marca },
        data: {
            nome: dados.nome
        }
    });
}

async function excluirMarca(id_marca) {
    const marca = await prisma.marca.findUnique({
        where: { id_marca }
    });

    if (!marca) {
        throw new Error("Marca não encontrada");
    }

    const totalProdutos = await prisma.produto.count({
        where: { id_marca }
    });

    if (totalProdutos > 0) {
        throw erroProdutosVinculados("Marca possui produtos vinculados", totalProdutos);
    }

    await prisma.marca.delete({
        where: { id_marca }
    });

    return marca;
}

export {
    editarCategoria,
    excluirCategoria,
    editarMarca,
    excluirMarca
};
