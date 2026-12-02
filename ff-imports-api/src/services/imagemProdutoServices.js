import prisma from "../prisma.js";

async function cadastrarImagemProduto(idProduto, arquivo) {

    // Verifica se o produto existe
    const produto = await prisma.produto.findUnique({
        where: {
            id_produto: Number(idProduto)
        }
    });

    if (!produto) {
        throw new Error("Produto não encontrado");
    }

    // Busca a última imagem cadastrada para o produto
    const ultimaImagem = await prisma.imagem_produto.findFirst({
        where: {
            id_produto: Number(idProduto)
        },
        orderBy: {
            ordem: "desc"
        }
    });

    // Define a próxima posição
    const proximaOrdem = ultimaImagem
        ? ultimaImagem.ordem + 1
        : 1;

    // A primeira imagem será a principal
    const principal = !ultimaImagem;

    // Registra a imagem no banco
    const imagem = await prisma.imagem_produto.create({
        data: {
            id_produto: Number(idProduto),
            url_imagem: `/uploads/produtos/${arquivo.filename}`,
            principal: principal,
            ordem: proximaOrdem
        }
    });

    return imagem;
}

async function listarImagensProduto(idProduto) {
    const id = Number(idProduto);

    const produto = await prisma.produto.findUnique({
        where: { id_produto: id }
    });

    if (!produto) {
        throw new Error("Produto não encontrado");
    }

    return await prisma.imagem_produto.findMany({
        where: { id_produto: id },
        orderBy: [
            { principal: "desc" },
            { ordem: "asc" }
        ]
    });
}

// 2. Definir uma imagem como principal
async function definirImagemPrincipal(idProduto, idImagem) {
    const id = Number(idProduto);
    const imagemId = Number(idImagem);

    const imagem = await prisma.imagem_produto.findFirst({
        where: {
            id_imagem: imagemId,
            id_produto: id
        }
    });

    if (!imagem) {
        throw new Error("Imagem não encontrada para este produto");
    }

    return await prisma.$transaction(async (tx) => {
        // Retira a condição de principal das demais imagens
        await tx.imagem_produto.updateMany({
            where: { id_produto: id },
            data: { principal: false }
        });

        // Define a imagem selecionada como principal
        return await tx.imagem_produto.update({
            where: { id_imagem: imagemId },
            data: { principal: true }
        });
    });
}

// 3. Substituir o arquivo de uma imagem
async function substituirImagemProduto(idProduto, idImagem, arquivo) {
    const id = Number(idProduto);
    const imagemId = Number(idImagem);

    const imagem = await prisma.imagem_produto.findFirst({
        where: {
            id_imagem: imagemId,
            id_produto: id
        }
    });

    if (!imagem) {
        throw new Error("Imagem não encontrada para este produto");
    }

    const imagemAtualizada = await prisma.imagem_produto.update({
        where: { id_imagem: imagemId },
        data: {
            url_imagem: `/uploads/produtos/${arquivo.filename}`
        }
    });

    return {
        imagemAtualizada,
        urlAntiga: imagem.url_imagem
    };
}

// 4. Excluir uma imagem
async function excluirImagemProduto(idProduto, idImagem) {
    const id = Number(idProduto);
    const imagemId = Number(idImagem);

    return await prisma.$transaction(async (tx) => {
        const imagem = await tx.imagem_produto.findFirst({
            where: {
                id_imagem: imagemId,
                id_produto: id
            }
        });

        if (!imagem) {
            throw new Error("Imagem não encontrada para este produto");
        }

        await tx.imagem_produto.delete({
            where: { id_imagem: imagemId }
        });

        // Se a imagem excluída era principal,
        // promove a primeira imagem restante.
        if (imagem.principal) {
            const proximaImagem = await tx.imagem_produto.findFirst({
                where: { id_produto: id },
                orderBy: { ordem: "asc" }
            });

            if (proximaImagem) {
                await tx.imagem_produto.update({
                    where: {
                        id_imagem: proximaImagem.id_imagem
                    },
                    data: { principal: true }
                });
            }
        }

        return imagem;
    });
}

export {
    cadastrarImagemProduto,
    listarImagensProduto,
    definirImagemPrincipal,
    substituirImagemProduto,
    excluirImagemProduto
};