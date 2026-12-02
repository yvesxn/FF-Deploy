import prisma from "../prisma.js";
import { removerArquivosUpload } from "../utils/arquivos.js";

const prazoRecuperacaoMs = 10 * 24 * 60 * 60 * 1000;

// filtros (opcional): { categorias: [ids], marcas: [ids] }
// Dentro do mesmo grupo vale "OU" (Apple ou Samsung);
// entre grupos vale "E" (Smartphones e Apple).
async function listarProdutos(page = 1, limit = 10, filtros = {}) {
    const pagina = Number(page);
    const limite = Number(limit);

    const skip = (pagina - 1) * limite;

    const categorias = filtros.categorias ?? [];
    const marcas = filtros.marcas ?? [];

    const filtroCategoria = categorias.length > 0
        ? { id_categoria: { in: categorias } }
        : {};

    const filtroMarca = marcas.length > 0
        ? { id_marca: { in: marcas } }
        : {};

    const where = {
        excluido_em: null,
        ...filtroCategoria,
        ...filtroMarca
    };

    const [produtos, total, porCategoria, porMarca] = await prisma.$transaction([
        prisma.produto.findMany({
            where,
            skip,
            take: limite,
            orderBy: {
                criado_em: "desc"
            },
            include: {
                categoria: true,
                marca: true,
                imagem_produto: {
                    orderBy: [
                        { principal: "desc" },
                        { ordem: "asc" }
                    ]
                }
            }
        }),

        prisma.produto.count({
            where
        }),

        // Contadores dos filtros: quantos produtos cada categoria teria
        // considerando as marcas marcadas (e vice-versa).
        prisma.produto.groupBy({
            by: ["id_categoria"],
            where: { excluido_em: null, ...filtroMarca },
            _count: { _all: true }
        }),

        prisma.produto.groupBy({
            by: ["id_marca"],
            where: { excluido_em: null, ...filtroCategoria },
            _count: { _all: true }
        })
    ]);

    const contarPor = (grupos, campo) => Object.fromEntries(
        grupos.map((grupo) => [grupo[campo], grupo._count._all])
    );

    return {
        produtos,
        contadores: {
            categorias: contarPor(porCategoria, "id_categoria"),
            marcas: contarPor(porMarca, "id_marca")
        },
        paginacao: {
            paginaAtual: pagina,
            produtosPorPagina: limite,
            totalProdutos: total,
            totalPaginas: Math.ceil(total / limite),
            proximaPagina: pagina < Math.ceil(total / limite)
                ? pagina + 1
                : null,
            paginaAnterior: pagina > 1
                ? pagina - 1
                : null
        }
    };
}

async function buscarProdutoPorId(id) {
    const produto = await prisma.produto.findUnique({
        where: {
            id_produto: Number(id),
            excluido_em: null
        },
        include: {
            categoria: true,
            marca: true,
            imagem_produto: true
        }
    });

    return produto;
}

async function listarProdutosExcluidos() {
    const produtos = await prisma.produto.findMany({
        where: {
            excluido_em: {
                not: null
            }
        },
        include: {
            categoria: true,
            marca: true,
            imagem_produto: true
        },
        orderBy: {
            excluido_em: "desc"
        }
    });

    const agora = Date.now();

    return produtos.map((produto) => ({
        ...produto,
        recuperavel: agora - produto.excluido_em.getTime() < prazoRecuperacaoMs
    }));
}

async function cadastrarProduto(dados) {
    const categoria = await prisma.categoria.findUnique({
        where: {
            id_categoria: dados.id_categoria
        }
    });

    if (!categoria) {
        throw new Error("Categoria não encontrada");
    }

    const marca = await prisma.marca.findUnique({
        where: {
            id_marca: dados.id_marca
        }
    });

    if (!marca) {
        throw new Error("Marca não encontrada");
    }

    const produto = await prisma.produto.create({
        data: {
            nome: dados.nome,
            descricao: dados.descricao,
            preco: dados.preco,
            especificacoes: dados.especificacoes,
            disponivel: dados.disponivel,
            categoria: {
                connect: {
                    id_categoria: dados.id_categoria
                }
            },
            marca: {
                connect: {
                    id_marca: dados.id_marca
                }
            }
        },
        include: {
            categoria: true,
            marca: true,
            imagem_produto: true
        }
    });

    return produto;
}

async function editarProduto(id_produto, dados) {
    const produtoExistente = await prisma.produto.findUnique({
        where: {
            id_produto
        }
    });

    // Produto excluído logicamente é tratado como inexistente na edição
    if (!produtoExistente || produtoExistente.excluido_em !== null) {
        throw new Error("Produto não encontrado");
    }

    if (dados.id_categoria !== undefined) {
        const categoria = await prisma.categoria.findUnique({
            where: {
                id_categoria: dados.id_categoria
            }
        });

        if (!categoria) {
            throw new Error("Categoria não encontrada");
        }
    }

    if (dados.id_marca !== undefined) {
        const marca = await prisma.marca.findUnique({
            where: {
                id_marca: dados.id_marca
            }
        });

        if (!marca) {
            throw new Error("Marca não encontrada");
        }
    }

    // Só altera os campos que foram enviados na requisição
    const dadosAtualizacao = {};

    if (dados.nome !== undefined) dadosAtualizacao.nome = dados.nome;
    if (dados.descricao !== undefined) dadosAtualizacao.descricao = dados.descricao;
    if (dados.preco !== undefined) dadosAtualizacao.preco = dados.preco;
    if (dados.especificacoes !== undefined) dadosAtualizacao.especificacoes = dados.especificacoes;
    if (dados.disponivel !== undefined) dadosAtualizacao.disponivel = dados.disponivel;

    if (dados.id_categoria !== undefined) {
        dadosAtualizacao.categoria = {
            connect: {
                id_categoria: dados.id_categoria
            }
        };
    }

    if (dados.id_marca !== undefined) {
        dadosAtualizacao.marca = {
            connect: {
                id_marca: dados.id_marca
            }
        };
    }

    const produto = await prisma.produto.update({
        where: {
            id_produto
        },
        data: dadosAtualizacao,
        include: {
            categoria: true,
            marca: true,
            imagem_produto: true
        }
    });

    return produto;
}

async function excluirProduto(id_produto) {
    const produto = await prisma.produto.findUnique({
        where: {
            id_produto
        }
    });

    if (!produto) {
        throw new Error("Produto não encontrado");
    }

    if (produto.excluido_em !== null) {
        throw new Error("Produto já foi excluído");
    }

    const excluido_em = new Date();

    // Soft delete: apenas registra a data de exclusão, sem executar DELETE.
    // O filtro "excluido_em: null" evita marcar duas vezes caso duas
    // requisições de exclusão cheguem ao mesmo tempo.
    const resultado = await prisma.produto.updateMany({
        where: {
            id_produto,
            excluido_em: null
        },
        data: {
            excluido_em
        }
    });

    if (resultado.count === 0) {
        throw new Error("Produto já foi excluído");
    }

    return {
        id_produto,
        nome: produto.nome,
        excluido_em
    };
}

async function recuperarProduto(id_produto) {
    const produto = await prisma.produto.findUnique({
        where: {
            id_produto
        }
    });

    if (!produto) {
        throw new Error("Produto não encontrado");
    }

    if (produto.excluido_em === null) {
        throw new Error("Produto não está excluído");
    }

    if (Date.now() - produto.excluido_em.getTime() >= prazoRecuperacaoMs) {
        throw new Error("Prazo para recuperação expirado");
    }

    return prisma.produto.update({
        where: {
            id_produto
        },
        data: {
            excluido_em: null
        },
        include: {
            categoria: true,
            marca: true,
            imagem_produto: true
        }
    });
}

export {
    listarProdutos,
    buscarProdutoPorId,
    listarProdutosExcluidos,
    cadastrarProduto,
    editarProduto,
    excluirProduto,
    recuperarProduto
};

// ================= EXCLUSÃO DEFINITIVA (LIXEIRA) =================

// Apaga as imagens do disco apenas dos produtos que realmente saíram do banco
// (protege contra um produto recuperado no meio da exclusão).
async function removerImagensDosApagados(produtos) {
    const ids = produtos.map((produto) => produto.id_produto);

    const aindaExistem = await prisma.produto.findMany({
        where: { id_produto: { in: ids } },
        select: { id_produto: true }
    });

    const idsQueFicaram = new Set(aindaExistem.map((produto) => produto.id_produto));

    const urls = [...new Set(produtos
        .filter((produto) => !idsQueFicaram.has(produto.id_produto))
        .flatMap((produto) => produto.imagem_produto.map((imagem) => imagem.url_imagem)))];

    if (urls.length === 0) return;

    // Não apaga um arquivo que outro produto ainda usa
    const aindaUsadas = await prisma.imagem_produto.findMany({
        where: { url_imagem: { in: urls } },
        select: { url_imagem: true }
    });

    const urlsEmUso = new Set(aindaUsadas.map((imagem) => imagem.url_imagem));

    await removerArquivosUpload(urls.filter((url) => !urlsEmUso.has(url)));
}

// Exclusão definitiva feita pelo administrador.
// Só é permitida para produtos que já estão na lixeira (soft delete).
async function excluirProdutoDefinitivamente(id_produto) {
    const produto = await prisma.produto.findUnique({
        where: { id_produto },
        include: { imagem_produto: true }
    });

    if (!produto) {
        throw new Error("Produto não encontrado");
    }

    if (produto.excluido_em === null) {
        throw new Error("Produto não está na lixeira");
    }

    // As imagens são apagadas do banco junto (ON DELETE CASCADE).
    // O filtro "excluido_em not null" evita apagar um produto recuperado no meio do caminho.
    const resultado = await prisma.produto.deleteMany({
        where: {
            id_produto,
            excluido_em: { not: null }
        }
    });

    if (resultado.count === 0) {
        throw new Error("Produto não está na lixeira");
    }

    await removerImagensDosApagados([produto]);

    return {
        id_produto,
        nome: produto.nome
    };
}

// Exclusão automática: apaga de vez os produtos que estão na lixeira
// há mais tempo que o prazo de recuperação (10 dias).
async function apagarProdutosExpirados() {
    const limite = new Date(Date.now() - prazoRecuperacaoMs);

    const filtroExpirados = {
        excluido_em: {
            not: null,
            lte: limite
        }
    };

    const expirados = await prisma.produto.findMany({
        where: filtroExpirados,
        include: { imagem_produto: true }
    });

    if (expirados.length === 0) {
        return 0;
    }

    const resultado = await prisma.produto.deleteMany({
        where: {
            id_produto: { in: expirados.map((produto) => produto.id_produto) },
            ...filtroExpirados
        }
    });

    await removerImagensDosApagados(expirados);

    return resultado.count;
}

export {
    excluirProdutoDefinitivamente,
    apagarProdutosExpirados
};