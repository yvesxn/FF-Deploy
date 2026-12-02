const API_URL = "http://localhost:3000/api/produtos";
const API_ORIGEM = "http://localhost:3000";
const WHATSAPP_NUMERO = "5561982008929";

// Elementos da página
const statusProduto = document.getElementById("produto-status");
const secaoProduto = document.querySelector(".produto-detalhe");

const imagemPrincipal = document.getElementById("produto-imagem");
const miniaturas = document.getElementById("produto-miniaturas");

const nomeProduto = document.getElementById("produto-nome");
const categoriaProduto = document.getElementById("produto-categoria");
const marcaProduto = document.getElementById("produto-marca");
const resumoProduto = document.getElementById("produto-resumo");
const precoProduto = document.getElementById("produto-preco");
const disponibilidadeProduto = document.getElementById("produto-disponibilidade");

const descricaoProduto = document.getElementById("produto-descricao");
const fichaTecnica = document.getElementById("produto-ficha-painel");

const botaoWhatsApp = document.getElementById("produto-whatsapp");

// Obtém o ID do produto pela URL
const parametrosURL = new URLSearchParams(window.location.search);
const idProduto = parametrosURL.get("id");

// Formata o preço para o padrão brasileiro
function formatarPreco(preco) {
    return Number(preco).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Monta o endereço completo da imagem
function obterURLImagem(caminho) {
    if (!caminho) return "";

    if (caminho.startsWith("http")) {
        return caminho;
    }

    return `${API_ORIGEM}${caminho}`;
}

// Exibe as imagens do produto
function carregarImagens(imagens) {

    miniaturas.innerHTML = "";

    const imagensOrdenadas = [...imagens].sort((a, b) => {
        if (a.principal !== b.principal) {
            return a.principal ? -1 : 1;
        }

        return a.ordem - b.ordem;
    });

    if (imagensOrdenadas.length === 0) {
        imagemPrincipal.hidden = true;

        const mensagem = document.createElement("p");
        mensagem.textContent = "Imagem não disponível";
        mensagem.classList.add("produto-sem-imagem");

        imagemPrincipal.parentElement.appendChild(mensagem);

        return;
    }

    imagensOrdenadas.forEach((imagem, indice) => {

        const urlImagem = obterURLImagem(imagem.url_imagem);

        // Cria o botão da miniatura
        const botao = document.createElement("button");
        botao.type = "button";
        botao.classList.add("produto-miniatura");

        botao.setAttribute(
            "aria-label",
            `Exibir imagem ${indice + 1}`
        );

        const imgMiniatura = document.createElement("img");
        imgMiniatura.src = urlImagem;
        imgMiniatura.alt = `Miniatura ${indice + 1}`;

        botao.appendChild(imgMiniatura);

        // Seleciona a imagem ao clicar na miniatura
        botao.addEventListener("click", () => {

            imagemPrincipal.src = urlImagem;
            imagemPrincipal.alt = `Imagem ${indice + 1} do produto`;

            miniaturas.querySelectorAll("button").forEach(item => {
                item.classList.remove("ativa");
            });

            botao.classList.add("ativa");
        });

        miniaturas.appendChild(botao);
    });

    // Define a imagem principal
    const imagemInicial = imagensOrdenadas[0];

    imagemPrincipal.src = obterURLImagem(imagemInicial.url_imagem);
    imagemPrincipal.alt = `Imagem de ${nomeProduto.textContent}`;
    imagemPrincipal.hidden = false;

    miniaturas.querySelector("button")?.classList.add("ativa");
}

// Exibe a ficha técnica
function carregarFichaTecnica(especificacoes) {

    fichaTecnica.innerHTML = "";

    if (!especificacoes) {
        fichaTecnica.textContent = "Nenhuma especificação cadastrada.";
        return;
    }

    const lista = document.createElement("ul");

    // Uma especificação por linha (ou separadas por ", " nos cadastros antigos)
    const itens = separarEspecificacoes(especificacoes);

    itens.forEach(especificacao => {

        lista.appendChild(criarItemEspecificacao(especificacao));
    });

    fichaTecnica.appendChild(lista);
}

// Preenche as informações na página
function exibirProduto(produto) {

    nomeProduto.textContent = produto.nome;
    document.title = `${produto.nome} - F&F Imports`;

    categoriaProduto.textContent =
        produto.categoria?.nome || "Categoria não informada";

    marcaProduto.textContent =
        `Marca: ${produto.marca?.nome || "Não informada"}`;

    // Ao lado da foto vai só um resumo (primeira frase); o texto
    // completo fica na seção "Descrição do produto", logo abaixo.
    const resumo = criarResumo(produto.descricao);

    resumoProduto.textContent = resumo || "Descrição não disponível.";

    descricaoProduto.textContent =
        produto.descricao || "Descrição não disponível.";

    // Se a descrição inteira já coube no resumo, não repete embaixo
    const secaoDescricao = descricaoProduto.closest(".produto-descricao");
    if (secaoDescricao) {
        secaoDescricao.hidden = Boolean(resumo) && resumo === produto.descricao.trim();
    }

    precoProduto.textContent = formatarPreco(produto.preco);

    // Disponibilidade
    if (produto.disponivel) {

        disponibilidadeProduto.textContent = "Disponível";
        disponibilidadeProduto.classList.add("disponivel");
        disponibilidadeProduto.classList.remove("indisponivel");

    } else {

        disponibilidadeProduto.textContent = "Indisponível";
        disponibilidadeProduto.classList.add("indisponivel");
        disponibilidadeProduto.classList.remove("disponivel");

    }

    // Imagens
    carregarImagens(produto.imagem_produto || []);

    // Ficha técnica
    carregarFichaTecnica(produto.especificacoes);

    // Mensagem personalizada para o WhatsApp
    const mensagem = `Olá! Gostaria de saber mais sobre o produto ${produto.nome} (ID: ${produto.id_produto}).`;

    botaoWhatsApp.href =
        `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;

    // Ajusta o texto do botão
    botaoWhatsApp.textContent = produto.disponivel
        ? "Consultar pelo WhatsApp"
        : "Consultar disponibilidade";

    // Exibe a página
    secaoProduto.hidden = false;
}

// Consulta o produto na API
async function carregarProduto() {

    if (!idProduto || !/^\d+$/.test(idProduto)) {

        statusProduto.textContent = "ID de produto inválido.";
        return;
    }

    try {

        const resposta = await fetch(`${API_URL}/${idProduto}`);

        if (resposta.status === 404) {
            throw new Error("Produto não encontrado.");
        }

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar o produto.");
        }

        const produto = await resposta.json();

        // Verifica se o produto existe
        if (!produto || !produto.id_produto) {
            throw new Error("Produto não encontrado.");
        }

        // Verifica se foi excluído
        if (produto.excluido_em !== null) {
            throw new Error("Este produto não está mais disponível no catálogo.");
        }

        exibirProduto(produto);

        statusProduto.hidden = true;

    } catch (erro) {

        console.error("Erro ao carregar produto:", erro);

        statusProduto.textContent = erro.message;

    }
}

// Inicializa a página
carregarProduto();


// Monta o endereço completo da imagem
function obterURLImagem(caminho) {
    if (!caminho) return "";

    if (caminho.startsWith("http")) {
        return caminho;
    }

    return `${API_ORIGEM}${caminho}`;
}

// Exibe as imagens do produto
function carregarImagens(imagens) {

    miniaturas.innerHTML = "";

    const imagensOrdenadas = [...imagens].sort((a, b) => {
        if (a.principal !== b.principal) {
            return a.principal ? -1 : 1;
        }

        return a.ordem - b.ordem;
    });

    if (imagensOrdenadas.length === 0) {
        imagemPrincipal.hidden = true;

        const mensagem = document.createElement("p");
        mensagem.textContent = "Imagem não disponível";
        mensagem.classList.add("produto-sem-imagem");

        imagemPrincipal.parentElement.appendChild(mensagem);

        return;
    }

    imagensOrdenadas.forEach((imagem, indice) => {

        const urlImagem = obterURLImagem(imagem.url_imagem);

        // Cria o botão da miniatura
        const botao = document.createElement("button");
        botao.type = "button";
        botao.classList.add("produto-miniatura");

        botao.setAttribute(
            "aria-label",
            `Exibir imagem ${indice + 1}`
        );

        const imgMiniatura = document.createElement("img");
        imgMiniatura.src = urlImagem;
        imgMiniatura.alt = `Miniatura ${indice + 1}`;

        botao.appendChild(imgMiniatura);

        // Seleciona a imagem ao clicar na miniatura
        botao.addEventListener("click", () => {

            imagemPrincipal.src = urlImagem;
            imagemPrincipal.alt = `Imagem ${indice + 1} do produto`;

            miniaturas.querySelectorAll("button").forEach(item => {
                item.classList.remove("ativa");
            });

            botao.classList.add("ativa");
        });

        miniaturas.appendChild(botao);
    });

    // Define a imagem principal
    const imagemInicial = imagensOrdenadas[0];

    imagemPrincipal.src = obterURLImagem(imagemInicial.url_imagem);
    imagemPrincipal.alt = `Imagem de ${nomeProduto.textContent}`;
    imagemPrincipal.hidden = false;

    miniaturas.querySelector("button")?.classList.add("ativa");
}

// Exibe a ficha técnica
function carregarFichaTecnica(especificacoes) {

    fichaTecnica.innerHTML = "";

    if (!especificacoes) {
        fichaTecnica.textContent = "Nenhuma especificação cadastrada.";
        return;
    }

    const lista = document.createElement("ul");

    // Uma especificação por linha (ou separadas por ", " nos cadastros antigos)
    const itens = separarEspecificacoes(especificacoes);

    itens.forEach(especificacao => {

        lista.appendChild(criarItemEspecificacao(especificacao));
    });

    fichaTecnica.appendChild(lista);
}

// Preenche as informações na página
function exibirProduto(produto) {

    nomeProduto.textContent = produto.nome;
    document.title = `${produto.nome} - F&F Imports`;

    categoriaProduto.textContent =
        produto.categoria?.nome || "Categoria não informada";

    marcaProduto.textContent =
        `Marca: ${produto.marca?.nome || "Não informada"}`;

    // Ao lado da foto vai só um resumo (primeira frase); o texto
    // completo fica na seção "Descrição do produto", logo abaixo.
    const resumo = criarResumo(produto.descricao);

    resumoProduto.textContent = resumo || "Descrição não disponível.";

    descricaoProduto.textContent =
        produto.descricao || "Descrição não disponível.";

    // Se a descrição inteira já coube no resumo, não repete embaixo
    const secaoDescricao = descricaoProduto.closest(".produto-descricao");
    if (secaoDescricao) {
        secaoDescricao.hidden = Boolean(resumo) && resumo === produto.descricao.trim();
    }

    precoProduto.textContent = formatarPreco(produto.preco);

    // Disponibilidade
    if (produto.disponivel) {

        disponibilidadeProduto.textContent = "Disponível";
        disponibilidadeProduto.classList.add("disponivel");
        disponibilidadeProduto.classList.remove("indisponivel");

    } else {

        disponibilidadeProduto.textContent = "Indisponível";
        disponibilidadeProduto.classList.add("indisponivel");
        disponibilidadeProduto.classList.remove("disponivel");

    }

    // Imagens
    carregarImagens(produto.imagem_produto || []);

    // Ficha técnica
    carregarFichaTecnica(produto.especificacoes);

    // Mensagem personalizada para o WhatsApp
    const mensagem = `Olá! Gostaria de saber mais sobre o produto ${produto.nome} (ID: ${produto.id_produto}).`;

    botaoWhatsApp.href =
        `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;

    // Ajusta o texto do botão
    botaoWhatsApp.textContent = produto.disponivel
        ? "Consultar pelo WhatsApp"
        : "Consultar disponibilidade";

    // Exibe a página
    secaoProduto.hidden = false;
}

// Consulta o produto na API
async function carregarProduto() {

    if (!idProduto || !/^\d+$/.test(idProduto)) {

        statusProduto.textContent = "ID de produto inválido.";
        return;
    }

    try {

        const resposta = await fetch(`${API_URL}/${idProduto}`);

        if (resposta.status === 404) {
            throw new Error("Produto não encontrado.");
        }

        if (!resposta.ok) {
            throw new Error("Não foi possível consultar o produto.");
        }

        const produto = await resposta.json();

        // Verifica se o produto existe
        if (!produto || !produto.id_produto) {
            throw new Error("Produto não encontrado.");
        }

        // Verifica se foi excluído
        if (produto.excluido_em !== null) {
            throw new Error("Este produto não está mais disponível no catálogo.");
        }

        exibirProduto(produto);

        statusProduto.hidden = true;

    } catch (erro) {

        console.error("Erro ao carregar produto:", erro);

        statusProduto.textContent = erro.message;

    }
}

// Inicializa a página
carregarProduto();


// ================= PRODUTOS SUGERIDOS (MESMA CATEGORIA) =================
// Preenche a seção "Mais produtos" com até 4 produtos da mesma
// categoria do produto aberto. Fica dentro de um bloco para não
// conflitar com outros nomes da página.
{
    const LIMITE_SUGESTOES = 4;

    const containerSugestoes = document.getElementById("produtos-relacionados");

    function mostrarMensagemSugestoes(texto, classe) {
        containerSugestoes.replaceChildren();

        const mensagem = document.createElement("p");
        mensagem.classList.add(classe);
        mensagem.textContent = texto;

        containerSugestoes.appendChild(mensagem);
    }

    // A API lista 10 produtos por página; aqui buscamos todas as páginas.
    async function buscarTodosProdutos() {
        const primeiraResposta = await fetch(`${API_URL}?page=1`);

        if (!primeiraResposta.ok) {
            throw new Error(`Erro HTTP: ${primeiraResposta.status}`);
        }

        const primeiraPagina = await primeiraResposta.json();
        const totalPaginas = primeiraPagina.paginacao?.totalPaginas ?? 1;

        const outrasPaginas = await Promise.all(
            Array.from({ length: Math.max(totalPaginas - 1, 0) }, (_, indice) =>
                fetch(`${API_URL}?page=${indice + 2}`)
                    .then(resposta => (resposta.ok ? resposta.json() : { produtos: [] }))
            )
        );

        return [primeiraPagina, ...outrasPaginas]
            .flatMap(pagina => pagina.produtos || []);
    }

    function obterImagemPrincipalSugestao(imagens) {
        if (!imagens || imagens.length === 0) {
            return null;
        }

        return imagens.find(imagem => imagem.principal) || imagens[0];
    }

    function criarCardSugestao(produto) {
        const card = document.createElement("a");
        card.classList.add("produto-relacionado");
        card.href = `produto.html?id=${encodeURIComponent(produto.id_produto)}`;

        const imagem = obterImagemPrincipalSugestao(produto.imagem_produto);

        if (imagem) {
            const img = document.createElement("img");
            img.src = obterURLImagem(imagem.url_imagem);
            img.alt = produto.nome;

            card.appendChild(img);
        } else {
            const semImagem = document.createElement("div");
            semImagem.textContent = "Imagem indisponível";
            semImagem.style.cssText =
                "display:flex;align-items:center;justify-content:center;" +
                "width:100%;height:200px;border-radius:10px;" +
                "background:#f1f1f1;color:#777;font-size:0.9rem;";

            card.appendChild(semImagem);
        }

        const nome = document.createElement("h3");
        nome.textContent = produto.nome;

        const preco = document.createElement("p");
        preco.textContent = formatarPreco(produto.preco);

        const acao = document.createElement("span");
        acao.classList.add("produto-relacionado-acao");
        acao.textContent = "Ver Produto";

        card.append(nome, preco, acao);

        return card;
    }

    async function carregarSugestoes() {
        if (!containerSugestoes || !idProduto || !/^\d+$/.test(idProduto)) {
            return;
        }

        mostrarMensagemSugestoes("Carregando sugestões...", "produto-carregando");

        try {
            // Busca o produto aberto para saber a categoria dele.
            const resposta = await fetch(`${API_URL}/${idProduto}`);

            if (!resposta.ok) {
                containerSugestoes.replaceChildren();
                return;
            }

            const produtoAtual = await resposta.json();
            const todosProdutos = await buscarTodosProdutos();

            // Mesma categoria, sem o próprio produto e sem excluídos.
            // Os disponíveis aparecem primeiro.
            const sugestoes = todosProdutos
                .filter(produto =>
                    produto.id_categoria === produtoAtual.id_categoria &&
                    produto.id_produto !== produtoAtual.id_produto &&
                    !produto.excluido_em
                )
                .sort((a, b) => Number(b.disponivel) - Number(a.disponivel))
                .slice(0, LIMITE_SUGESTOES);

            if (sugestoes.length === 0) {
                mostrarMensagemSugestoes(
                    "Nenhum outro produto desta categoria no momento.",
                    "produto-carregando"
                );
                return;
            }

            containerSugestoes.replaceChildren(...sugestoes.map(criarCardSugestao));

        } catch (erro) {
            console.error("Erro ao carregar produtos sugeridos:", erro);

            mostrarMensagemSugestoes(
                "Não foi possível carregar as sugestões.",
                "produto-erro"
            );
        }
    }

    carregarSugestoes();
}


// ================= FORMATAÇÃO DA DESCRIÇÃO E DA FICHA TÉCNICA =================

// Resumo exibido ao lado da foto: a primeira frase da descrição,
// com no máximo 160 caracteres (cortado no fim de uma palavra).
function criarResumo(descricao) {
    const texto = (descricao || "").trim();
    if (!texto) return "";

    const primeiroParagrafo = texto.split(/\r?\n/)[0].trim();
    const primeiraFrase = primeiroParagrafo.match(/^.+?[.!?](?=\s|$)/)?.[0] || primeiroParagrafo;

    const LIMITE = 160;
    if (primeiraFrase.length <= LIMITE) {
        return primeiraFrase;
    }

    const cortado = primeiraFrase.slice(0, LIMITE);
    return `${cortado.slice(0, cortado.lastIndexOf(" ")).replace(/[\s,;:]+$/, "")}…`;
}

// Separa as especificações: uma por linha. Cadastros antigos, feitos
// numa linha só, são separados por ", " (vírgula + espaço), para não
// quebrar números como "6,1 polegadas".
function separarEspecificacoes(texto) {
    const partes = texto.includes("\n")
        ? texto.split(/\r?\n/)
        : texto.split(/[,;]\s+/);

    return partes
        .map(parte => parte.trim().replace(/^[-•*]\s*/, ""))
        .filter(parte => parte !== "");
}

// "Memória: 128GB" vira "<strong>Memória:</strong> 128GB"
function criarItemEspecificacao(especificacao) {
    const item = document.createElement("li");
    const separador = especificacao.indexOf(":");

    if (separador > 0 && separador < especificacao.length - 1) {
        const rotulo = document.createElement("strong");
        rotulo.textContent = `${especificacao.slice(0, separador).trim()}:`;

        item.append(rotulo, ` ${especificacao.slice(separador + 1).trim()}`);
    } else {
        item.textContent = especificacao;
    }

    return item;
}
