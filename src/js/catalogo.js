
const API_URL = "https://ff-imports.onrender.com/api/produtos";
const API_ORIGEM = "https://ff-imports.onrender.com";
const containerProdutos = document.querySelector(".produtos-container");
const mensagemSemResultados = document.getElementById("sem-resultados");

// Formata o preço para moeda brasileira.
function formatarPreco(preco) {
    return Number(preco).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Seleciona a imagem principal do produto.
function obterImagemPrincipal(imagens) {
    if (!imagens || imagens.length === 0) {
        return null;
    }

    return imagens.find(imagem => imagem.principal) || imagens[0];
}

// Cria o card de cada produto.
function criarCardProduto(produto) {
    const card = document.createElement("div");
    card.classList.add("produto-card");

    card.dataset.productId = produto.id_produto;
    card.dataset.categoria = produto.categoria?.nome.toLowerCase() || "";
    card.dataset.marca = produto.marca?.nome.toLowerCase() || "";

    const imagem = obterImagemPrincipal(produto.imagem_produto);

    if (imagem) {
        const img = document.createElement("img");

        img.src = imagem.url_imagem.startsWith("http")
            ? imagem.url_imagem
            : `${API_ORIGEM}${imagem.url_imagem}`;
        img.alt = produto.nome;

        card.appendChild(img);
    } else {
        const placeholder = document.createElement("div");
        placeholder.classList.add("produto-imagem-placeholder");
        placeholder.textContent = "Imagem indisponível";

        card.appendChild(placeholder);
    }

    const nome = document.createElement("h3");
    nome.textContent = produto.nome;

    const categoria = document.createElement("p");
    categoria.textContent = produto.categoria?.nome || "Categoria não informada";

    const marca = document.createElement("p");
    marca.textContent = produto.marca?.nome || "Marca não informada";

    const preco = document.createElement("p");
    preco.textContent = formatarPreco(produto.preco);

    const disponibilidade = document.createElement("p");

    if (produto.disponivel) {
        disponibilidade.textContent = "Disponível";
        disponibilidade.classList.add("produto-disponivel");
    } else {
        disponibilidade.textContent = "Indisponível";
        disponibilidade.classList.add("produto-indisponivel");
    }

    const botao = document.createElement("button");
    botao.classList.add("btn", "btn-success");
    botao.textContent = "Ver Produto";

    botao.addEventListener("click", () => {
        window.location.href =
            `produto.html?id=${encodeURIComponent(produto.id_produto)}`;
    });

    card.append(nome, categoria, marca, preco, disponibilidade, botao);

    return card;
}

// ================= CATÁLOGO: PRODUTOS, FILTROS E PAGINAÇÃO =================
// Os filtros e a paginação são resolvidos pela API:
//   GET /api/produtos?page=2&categoria=1,3&marca=5
// Assim o filtro considera TODOS os produtos, e não só a página aberta.
// No mesmo grupo vale "OU" (Apple ou Samsung); entre grupos vale "E"
// (Smartphones e Apple).
// Fica dentro de um bloco para não conflitar com outros nomes da página.
{
    const API_CATALOGO = "https://ff-imports.onrender.com/api";

    const containerFiltros = document.querySelector(".filtros-container");
    const opcoesPorGrupo = {
        categoria: document.getElementById("filtros-categoria"),
        marca: document.getElementById("filtros-marca")
    };
    const resumoFiltros = document.getElementById("resumo-filtros");
    const botaoVerResultados = document.getElementById("aplicar-filtros");
    const paginacao = containerProdutos.querySelector(".pag-altern");

    // Filtros marcados (guardam os IDs de categoria e marca).
    const filtrosSelecionados = {
        categoria: new Set(),
        marca: new Set()
    };

    let paginaAtual = 1;
    let totalPaginas = 1;
    let ultimosContadores = null;

    // Evita que uma resposta antiga sobrescreva uma mais nova
    // quando o usuário clica em vários filtros ou páginas rapidamente.
    let ultimaRequisicao = 0;

    // ---------- Busca de produtos na API ----------

    function montarURLProdutos(pagina) {
        const parametros = new URLSearchParams({ page: pagina });

        if (filtrosSelecionados.categoria.size > 0) {
            parametros.set("categoria", [...filtrosSelecionados.categoria].join(","));
        }

        if (filtrosSelecionados.marca.size > 0) {
            parametros.set("marca", [...filtrosSelecionados.marca].join(","));
        }

        return `${API_URL}?${parametros}`;
    }

    async function carregarProdutos(pagina = 1, rolarAteProdutos = false) {
        const idRequisicao = ++ultimaRequisicao;

        try {
            const resposta = await fetch(montarURLProdutos(pagina));

            if (!resposta.ok) {
                throw new Error(`Erro HTTP: ${resposta.status}`);
            }

            const dados = await resposta.json();

            if (idRequisicao !== ultimaRequisicao) {
                return;
            }

            const produtos = dados.produtos || [];

            renderizarProdutos(produtos);

            paginaAtual = dados.paginacao?.paginaAtual ?? pagina;
            totalPaginas = Math.max(dados.paginacao?.totalPaginas ?? 1, 1);
            renderizarPaginacao();

            atualizarContadores(dados.contadores);
            atualizarResumo(dados.paginacao?.totalProdutos ?? produtos.length);

            if (rolarAteProdutos) {
                containerProdutos.scrollIntoView({ behavior: "smooth", block: "start" });
            }

        } catch (erro) {
            if (idRequisicao !== ultimaRequisicao) {
                return;
            }

            console.error("Erro ao carregar produtos:", erro);

            containerProdutos
                .querySelectorAll(".produto-card")
                .forEach(card => card.remove());

            paginacao.replaceChildren();

            mensagemSemResultados.hidden = false;
            mensagemSemResultados.textContent =
                "Não foi possível carregar os produtos. Tente novamente mais tarde.";
        }
    }

    // ---------- Produtos ----------

    function renderizarProdutos(produtos) {
        // Remove apenas os cards antigos.
        containerProdutos
            .querySelectorAll(".produto-card")
            .forEach(card => card.remove());

        // Os cards entram antes da paginação, que fica sempre no final.
        produtos.forEach(produto => {
            containerProdutos.insertBefore(criarCardProduto(produto), paginacao);
        });

        mensagemSemResultados.textContent = "Nenhum produto encontrado.";
        mensagemSemResultados.hidden = produtos.length > 0;
    }

    // ---------- Paginação ----------

    // Mostra apenas os números das páginas para o usuário clicar.
    function renderizarPaginacao() {
        paginacao.replaceChildren();

        for (let pagina = 1; pagina <= totalPaginas; pagina++) {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "num";
            botao.textContent = String(pagina);

            // Página atual fica marcada e desabilitada.
            if (pagina === paginaAtual) {
                botao.disabled = true;
                botao.setAttribute("aria-current", "page");
            }

            botao.addEventListener("click", () => carregarProdutos(pagina, true));

            paginacao.appendChild(botao);
        }
    }

    // ---------- Filtros ----------

    // Cria um botão no mesmo formato que existia fixo no HTML
    function criarChip(grupo, id, nome) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "filtro-chip";
        chip.dataset.filterGroup = grupo;
        chip.dataset.filterValue = String(id);
        chip.setAttribute("aria-pressed", "false");

        const texto = document.createElement("span");
        texto.textContent = nome;

        const contador = document.createElement("small");
        contador.className = "filtro-chip-count";
        contador.textContent = "0";

        chip.append(texto, contador);
        return chip;
    }

    function mostrarMensagemFiltro(container, texto) {
        const mensagem = document.createElement("p");
        mensagem.className = "filtro-mensagem";
        mensagem.textContent = texto;
        container.replaceChildren(mensagem);
    }

    function preencherGrupo(grupo, itens, campoId) {
        const container = opcoesPorGrupo[grupo];

        if (itens.length === 0) {
            mostrarMensagemFiltro(
                container,
                grupo === "categoria" ? "Nenhuma categoria cadastrada." : "Nenhuma marca cadastrada."
            );
            return;
        }

        container.replaceChildren(
            ...itens.map(item => criarChip(grupo, item[campoId], item.nome))
        );
    }

    // Busca as categorias e marcas cadastradas no painel administrativo
    async function carregarFiltros() {
        try {
            const [resCategorias, resMarcas] = await Promise.all([
                fetch(`${API_CATALOGO}/categorias`),
                fetch(`${API_CATALOGO}/marcas`)
            ]);

            if (!resCategorias.ok || !resMarcas.ok) {
                throw new Error("Erro HTTP ao carregar filtros");
            }

            preencherGrupo("categoria", await resCategorias.json(), "id_categoria");
            preencherGrupo("marca", await resMarcas.json(), "id_marca");

        } catch (erro) {
            console.error("Erro ao carregar filtros:", erro);

            Object.values(opcoesPorGrupo).forEach(container => {
                mostrarMensagemFiltro(container, "Não foi possível carregar os filtros.");
            });
        }
    }

    // Os contadores vêm da API e consideram todos os produtos:
    // o número de cada categoria leva em conta as marcas marcadas, e vice-versa.
    function atualizarContadores(contadores) {
        if (contadores) {
            ultimosContadores = contadores;
        }

        const porGrupo = {
            categoria: ultimosContadores?.categorias ?? {},
            marca: ultimosContadores?.marcas ?? {}
        };

        containerFiltros.querySelectorAll(".filtro-chip").forEach(chip => {
            const { filterGroup, filterValue } = chip.dataset;
            const total = porGrupo[filterGroup][filterValue] ?? 0;

            chip.querySelector(".filtro-chip-count").textContent = total;
        });
    }

    function atualizarResumo(totalProdutos) {
        const quantidadeFiltros =
            filtrosSelecionados.categoria.size + filtrosSelecionados.marca.size;

        const textoFiltros = quantidadeFiltros === 1
            ? "1 filtro ativo"
            : `${quantidadeFiltros} filtros ativos`;

        const textoProdutos = totalProdutos === 1
            ? "1 produto"
            : `${totalProdutos} produtos`;

        resumoFiltros.textContent = `${textoFiltros} · ${textoProdutos}`;
    }

    // Um único "ouvinte" no container atende todos os botões de filtro,
    // inclusive os criados depois pela API.
    containerFiltros.addEventListener("click", (evento) => {
        const chip = evento.target.closest(".filtro-chip");
        if (!chip) return;

        const { filterGroup, filterValue } = chip.dataset;
        const selecionados = filtrosSelecionados[filterGroup];

        if (selecionados.has(filterValue)) {
            selecionados.delete(filterValue);
        } else {
            selecionados.add(filterValue);
        }

        chip.setAttribute("aria-pressed", String(selecionados.has(filterValue)));

        // Ao mudar o filtro, volta para a primeira página.
        carregarProdutos(1);
    });

    // A lista já é filtrada ao clicar nos botões;
    // aqui apenas levamos o usuário até os produtos (útil no celular).
    botaoVerResultados.addEventListener("click", () => {
        containerProdutos.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    // ---------- Início ----------

    async function iniciarCatalogo() {
        // Os filtros são criados primeiro para que os contadores
        // dos produtos já encontrem os botões na tela.
        await carregarFiltros();
        await carregarProdutos(1);
    }

    iniciarCatalogo();
}
