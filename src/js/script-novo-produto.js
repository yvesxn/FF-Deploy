const API_BASE = "https://ff-imports.onrender.com/api";
const API_ORIGEM = "https://ff-imports.onrender.com";
const TOKEN_KEY = "ff_admin_token";
const USER_KEY = "ff_admin_user";

const token = localStorage.getItem(TOKEN_KEY);

// Proteção de rota administrativa
if (!token) {
    window.location.href = "login.html";
}

function encerrarSessao() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.location.href = "login.html";
}

function headersAutenticados(json = true) {
    const headers = {
        Authorization: `Bearer ${token}`
    };
    if (json) {
        headers["Content-Type"] = "application/json";
    }
    return headers;
}

function formatarPrecoBRL(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

function formatarPrecoInput(valor) {
    return Number(valor).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function converterPrecoParaNumero(texto) {
    if (!texto) return NaN;
    const limpo = String(texto)
        .replace(/[R$\s]/g, "")
        .replace(/\./g, "")
        .replace(",", ".");
    return Number(limpo);
}

document.addEventListener("DOMContentLoaded", async () => {
    // Exibe nome do administrador logado
    try {
        const adminSalvo = JSON.parse(localStorage.getItem(USER_KEY) || "null");
        if (adminSalvo?.nome) {
            document.getElementById("admin-nome").textContent = adminSalvo.nome;
        }
    } catch (_) {
        // Ignora erro de parse
    }

    // Elementos de navegação e seções
    const menuProdutos = document.getElementById("menu-produtos");
    const menuCategorias = document.getElementById("menu-categorias");
    const menuMarcas = document.getElementById("menu-marcas");
    const menuSair = document.getElementById("menu-sair");

    const viewList = document.getElementById("view-list");
    const viewForm = document.getElementById("view-form");
    const viewCategories = document.getElementById("view-categories");
    const viewBrands = document.getElementById("view-brands");
    const fabAddProduct = document.getElementById("fab-add-product");
    const views = [viewList, viewForm, viewCategories, viewBrands];
    const menuItems = [menuProdutos, menuCategorias, menuMarcas];

    // Lixeira (produtos excluídos)
    const menuLixeira = document.getElementById("menu-lixeira");
    const viewTrash = document.getElementById("view-trash");
    const trashStatus = document.getElementById("trash-status");
    const trashContainer = document.getElementById("trash-container");
    views.push(viewTrash);
    menuItems.push(menuLixeira);

    const feedbackEl = document.getElementById("admin-feedback");
    const statusText = document.getElementById("status-text");
    const productsContainer = document.getElementById("products-container");

    // Elementos do formulário
    const formTitulo = document.getElementById("form-titulo");
    const formSubtitulo = document.getElementById("form-subtitulo");
    const cadastroForm = document.getElementById("cadastro-form");
    const categoriaForm = document.getElementById("categoria-form");
    const marcaForm = document.getElementById("marca-form");
    const categoriaNome = document.getElementById("categoria-nome");
    const categoriaDescricao = document.getElementById("categoria-descricao");
    const marcaNome = document.getElementById("marca-nome");
    const categoriesContainer = document.getElementById("categories-container");
    const brandsContainer = document.getElementById("brands-container");
    const areaUpload = document.getElementById("area-upload");
    const inputFoto = document.getElementById("input-foto");
    const previewImg = document.getElementById("preview-img");
    const nomeProd = document.getElementById("nome-prod");
    const categoriaProd = document.getElementById("categoria-prod");
    const marcaProd = document.getElementById("marca-prod");
    const precoProd = document.getElementById("preco-prod");
    const disponivelProd = document.getElementById("disponivel-prod");
    const especProd = document.getElementById("espec-prod");
    const descProd = document.getElementById("desc-prod");
    const btnSalvar = document.getElementById("save-product");
    const btnCancelar = document.getElementById("cancel-edit");

    let produtosCache = [];
    let produtoEditando = null;
    let categoriasCache = [];
    let marcasCache = [];

    function mostrarFeedback(mensagem, tipo = "sucesso") {
        feedbackEl.textContent = mensagem;
        feedbackEl.classList.toggle("erro", tipo === "erro");
        feedbackEl.hidden = false;
        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function ocultarFeedback() {
        feedbackEl.hidden = true;
        feedbackEl.textContent = "";
        feedbackEl.classList.remove("erro");
    }

    function resetarFormulario() {
        produtoEditando = null;
        cadastroForm.reset();
        inputFoto.value = "";
        previewImg.src = "";
        previewImg.style.display = "none";
        areaUpload.classList.remove("has-image");

        formTitulo.textContent = "Novo Produto";
        formSubtitulo.textContent = "Preencha as informações e adicione a imagem do item";
        btnSalvar.textContent = "Cadastrar produto";
        btnCancelar.classList.add("hidden");
    }

    function mostrarTela(view, menuAtivo = null) {
        views.forEach((item) => item.classList.toggle("hidden", item !== view));
        menuItems.forEach((item) => item.classList.toggle("active", item === menuAtivo));
        fabAddProduct.classList.toggle("hidden", view !== viewList);
    }

    function mostrarLista() {
        mostrarTela(viewList, menuProdutos);
    }

    function mostrarFormulario(modoEdicao = false) {
        if (!modoEdicao) {
            resetarFormulario();
        }
        mostrarTela(viewForm, menuProdutos);
    }

    menuProdutos.addEventListener("click", () => {
        ocultarFeedback();
        resetarFormulario();
        mostrarLista();
    });

    fabAddProduct.addEventListener("click", () => {
        ocultarFeedback();
        mostrarFormulario(false);
    });

    menuCategorias.addEventListener("click", () => {
        ocultarFeedback();
        mostrarTela(viewCategories, menuCategorias);
    });

    menuMarcas.addEventListener("click", () => {
        ocultarFeedback();
        mostrarTela(viewBrands, menuMarcas);
    });

    btnCancelar.addEventListener("click", () => {
        ocultarFeedback();
        resetarFormulario();
        mostrarLista();
    });

    menuSair.addEventListener("click", () => {
        encerrarSessao();
    });

    // Pré-visualização da imagem selecionada
    inputFoto.addEventListener("change", () => {
        const arquivo = inputFoto.files?.[0];
        if (!arquivo) return;

        const leitor = new FileReader();
        leitor.onload = (e) => {
            previewImg.src = e.target.result;
            previewImg.style.display = "block";
            areaUpload.classList.add("has-image");
        };
        leitor.readAsDataURL(arquivo);
    });

    function preencherSelect(elemento, textoInicial, itens, propriedadeId) {
        elemento.replaceChildren();
        const opcaoInicial = document.createElement("option");
        opcaoInicial.value = "";
        opcaoInicial.textContent = textoInicial;
        elemento.appendChild(opcaoInicial);

        itens.forEach((item) => {
            const opcao = document.createElement("option");
            opcao.value = item[propriedadeId];
            opcao.textContent = item.nome;
            elemento.appendChild(opcao);
        });
    }

    function renderizarCatalogo(container, itens, incluirDescricao = false) {
        container.replaceChildren();

        if (itens.length === 0) {
            const vazio = document.createElement("li");
            vazio.textContent = "Nenhum cadastro encontrado.";
            container.appendChild(vazio);
            return;
        }

        itens.forEach((item) => {
            const linha = document.createElement("li");
            const nome = document.createElement("strong");
            nome.textContent = item.nome;
            linha.appendChild(nome);

            if (incluirDescricao && item.descricao) {
                const descricao = document.createElement("span");
                descricao.textContent = item.descricao;
                linha.appendChild(descricao);
            }

            // Botões de editar e excluir (categorias e marcas)
            linha.classList.add("catalog-item");
            linha.appendChild(criarAcoesCatalogo(item, linha, container === categoriesContainer));

            container.appendChild(linha);
        });
    }

    // ================= EDIÇÃO E EXCLUSÃO DE CATEGORIAS E MARCAS =================

    // Informações de cada tipo, para reaproveitar as mesmas funções
    function configCatalogo(ehCategoria) {
        return ehCategoria
            ? {
                endpoint: "categorias",
                campoId: "id_categoria",
                nomeTipo: "categoria",
                container: categoriesContainer,
                cache: () => categoriasCache
            }
            : {
                endpoint: "marcas",
                campoId: "id_marca",
                nomeTipo: "marca",
                container: brandsContainer,
                cache: () => marcasCache
            };
    }

    function criarAcoesCatalogo(item, linha, ehCategoria) {
        const acoes = document.createElement("div");
        acoes.className = "catalog-actions";

        const btnEditar = document.createElement("button");
        btnEditar.type = "button";
        btnEditar.className = "btn-edit";
        btnEditar.textContent = "Editar";
        btnEditar.addEventListener("click", () => iniciarEdicaoCatalogo(item, linha, ehCategoria));

        const btnExcluir = document.createElement("button");
        btnExcluir.type = "button";
        btnExcluir.className = "btn-delete";
        btnExcluir.textContent = "Excluir";
        btnExcluir.addEventListener("click", () => excluirItemCatalogo(item, ehCategoria, btnExcluir));

        acoes.append(btnEditar, btnExcluir);
        return acoes;
    }

    // Troca o item da lista por um pequeno formulário de edição
    function iniciarEdicaoCatalogo(item, linha, ehCategoria) {
        ocultarFeedback();
        const config = configCatalogo(ehCategoria);

        const form = document.createElement("form");
        form.className = "catalog-edit-form";

        const inputNome = document.createElement("input");
        inputNome.type = "text";
        inputNome.maxLength = 100;
        inputNome.required = true;
        inputNome.value = item.nome;
        inputNome.setAttribute("aria-label", `Nome da ${config.nomeTipo}`);
        form.appendChild(inputNome);

        let inputDescricao = null;
        if (ehCategoria) {
            inputDescricao = document.createElement("textarea");
            inputDescricao.value = item.descricao || "";
            inputDescricao.placeholder = "Descrição (opcional)";
            inputDescricao.setAttribute("aria-label", "Descrição da categoria");
            form.appendChild(inputDescricao);
        }

        const botoes = document.createElement("div");
        botoes.className = "catalog-actions";

        const btnSalvarItem = document.createElement("button");
        btnSalvarItem.type = "submit";
        btnSalvarItem.className = "btn-edit";
        btnSalvarItem.textContent = "Salvar";

        const btnCancelarItem = document.createElement("button");
        btnCancelarItem.type = "button";
        btnCancelarItem.className = "btn-cancel-item";
        btnCancelarItem.textContent = "Cancelar";
        btnCancelarItem.addEventListener("click", () => {
            renderizarCatalogo(config.container, config.cache(), ehCategoria);
        });

        botoes.append(btnSalvarItem, btnCancelarItem);
        form.appendChild(botoes);

        form.addEventListener("submit", (evento) => {
            evento.preventDefault();

            const nome = inputNome.value.trim();
            if (!nome) {
                mostrarFeedback(`Informe o nome da ${config.nomeTipo}.`, "erro");
                return;
            }

            const payload = { nome };
            if (ehCategoria) {
                payload.descricao = inputDescricao.value.trim() || null;
            }

            salvarEdicaoCatalogo(item, ehCategoria, payload, btnSalvarItem);
        });

        linha.replaceChildren(form);
        inputNome.focus();
    }

    async function salvarEdicaoCatalogo(item, ehCategoria, payload, botao) {
        const config = configCatalogo(ehCategoria);
        botao.disabled = true;
        botao.textContent = "Salvando...";

        try {
            const resposta = await fetch(`${API_BASE}/${config.endpoint}/${item[config.campoId]}`, {
                method: "PUT",
                headers: headersAutenticados(true),
                body: JSON.stringify(payload)
            });

            if (resposta.status === 401) {
                encerrarSessao();
                return;
            }

            const dados = await resposta.json().catch(() => ({}));
            if (!resposta.ok) {
                throw new Error(dados.mensagem || `Não foi possível atualizar a ${config.nomeTipo}.`);
            }

            await atualizarAposMudancaCatalogo(
                `${ehCategoria ? "Categoria atualizada" : "Marca atualizada"} com sucesso!`
            );
        } catch (erro) {
            console.error(`Erro ao atualizar ${config.nomeTipo}:`, erro);
            mostrarFeedback(erro.message, "erro");
            botao.disabled = false;
            botao.textContent = "Salvar";
        }
    }

    async function excluirItemCatalogo(item, ehCategoria, botao) {
        const config = configCatalogo(ehCategoria);
        const confirmar = window.confirm(`Deseja realmente excluir a ${config.nomeTipo} "${item.nome}"?`);
        if (!confirmar) return;

        ocultarFeedback();
        botao.disabled = true;

        try {
            const resposta = await fetch(`${API_BASE}/${config.endpoint}/${item[config.campoId]}`, {
                method: "DELETE",
                headers: headersAutenticados(false)
            });

            if (resposta.status === 401) {
                encerrarSessao();
                return;
            }

            const dados = await resposta.json().catch(() => ({}));
            if (!resposta.ok) {
                throw new Error(dados.mensagem || `Não foi possível excluir a ${config.nomeTipo}.`);
            }

            await atualizarAposMudancaCatalogo(
                `${ehCategoria ? "Categoria" : "Marca"} "${item.nome}" excluída com sucesso.`
            );
        } catch (erro) {
            console.error(`Erro ao excluir ${config.nomeTipo}:`, erro);
            mostrarFeedback(erro.message, "erro");
            botao.disabled = false;
        }
    }

    // Recarrega listas, selects do formulário e produtos (que exibem os nomes)
    async function atualizarAposMudancaCatalogo(mensagem) {
        const catalogoAtualizado = await carregarCategoriasEMarcas();
        await carregarProdutos();
        mostrarFeedback(
            catalogoAtualizado ? mensagem : `${mensagem} Não foi possível atualizar a lista.`,
            catalogoAtualizado ? "sucesso" : "erro"
        );
    }

    // Carrega categorias e marcas do backend
    async function carregarCategoriasEMarcas() {
        try {
            const [resCat, resMarca] = await Promise.all([
                fetch(`${API_BASE}/categorias`),
                fetch(`${API_BASE}/marcas`)
            ]);

            if (!resCat.ok || !resMarca.ok) {
                throw new Error("Não foi possível carregar categorias e marcas da API.");
            }

            categoriasCache = await resCat.json();
            marcasCache = await resMarca.json();
            preencherSelect(categoriaProd, "Selecione uma categoria", categoriasCache, "id_categoria");
            preencherSelect(marcaProd, "Selecione uma marca", marcasCache, "id_marca");
            renderizarCatalogo(categoriesContainer, categoriasCache, true);
            renderizarCatalogo(brandsContainer, marcasCache);
            return true;
        } catch (erro) {
            console.error("Erro ao carregar categorias e marcas:", erro);
            mostrarFeedback("Não foi possível carregar categorias e marcas da API.", "erro");
            return false;
        }
    }

    async function salvarCadastroCatalogo({ form, botao, endpoint, payload, mensagem, rotuloBotao }) {
        ocultarFeedback();
        botao.disabled = true;
        botao.textContent = "Salvando...";

        try {
            const resposta = await fetch(`${API_BASE}/${endpoint}`, {
                method: "POST",
                headers: headersAutenticados(true),
                body: JSON.stringify(payload)
            });

            if (resposta.status === 401) {
                encerrarSessao();
                return;
            }

            const dados = await resposta.json().catch(() => ({}));
            if (!resposta.ok) {
                throw new Error(dados.mensagem || "Não foi possível salvar o cadastro.");
            }

            form.reset();
            const catalogoAtualizado = await carregarCategoriasEMarcas();
            mostrarFeedback(
                catalogoAtualizado
                    ? mensagem
                    : `${mensagem} Não foi possível atualizar a lista.`,
                catalogoAtualizado ? "sucesso" : "erro"
            );
        } catch (erro) {
            console.error("Erro ao cadastrar item do catálogo:", erro);
            mostrarFeedback(erro.message, "erro");
        } finally {
            botao.disabled = false;
            botao.textContent = rotuloBotao;
        }
    }

    categoriaForm.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nome = categoriaNome.value.trim();
        if (!nome) {
            mostrarFeedback("Informe o nome da categoria.", "erro");
            return;
        }

        salvarCadastroCatalogo({
            form: categoriaForm,
            botao: document.getElementById("save-category"),
            endpoint: "categorias",
            rotuloBotao: "Cadastrar categoria",
            payload: {
                nome,
                descricao: categoriaDescricao.value.trim() || null
            },
            mensagem: "Categoria cadastrada com sucesso!"
        });
    });

    marcaForm.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const nome = marcaNome.value.trim();
        if (!nome) {
            mostrarFeedback("Informe o nome da marca.", "erro");
            return;
        }

        salvarCadastroCatalogo({
            form: marcaForm,
            botao: document.getElementById("save-brand"),
            endpoint: "marcas",
            rotuloBotao: "Cadastrar marca",
            payload: { nome },
            mensagem: "Marca cadastrada com sucesso!"
        });
    });

    function iniciarEdicao(produto) {
        ocultarFeedback();
        produtoEditando = produto;

        formTitulo.textContent = "Editar Produto";
        formSubtitulo.textContent = `Editando: ${produto.nome}`;
        btnSalvar.textContent = "Salvar alterações";
        btnCancelar.classList.remove("hidden");

        nomeProd.value = produto.nome || "";
        categoriaProd.value = String(produto.id_categoria || "");
        marcaProd.value = String(produto.id_marca || "");
        precoProd.value = formatarPrecoInput(produto.preco);
        disponivelProd.value = produto.disponivel ? "true" : "false";
        especProd.value = produto.especificacoes || "";
        descProd.value = produto.descricao || "";
        inputFoto.value = "";

        const imagemPrincipal = produto.imagem_produto?.find((img) => img.principal) || produto.imagem_produto?.[0];
        if (imagemPrincipal) {
            previewImg.src = imagemPrincipal.url_imagem.startsWith("http")
                ? imagemPrincipal.url_imagem
                : `${API_ORIGEM}${imagemPrincipal.url_imagem}`;
            previewImg.style.display = "block";
            areaUpload.classList.add("has-image");
        } else {
            previewImg.src = "";
            previewImg.style.display = "none";
            areaUpload.classList.remove("has-image");
        }

        mostrarFormulario(true);
    }

    async function excluirProduto(produto) {
        const confirmar = window.confirm(`Deseja realmente excluir o produto "${produto.nome}"?`);
        if (!confirmar) return;

        ocultarFeedback();

        try {
            const resposta = await fetch(`${API_BASE}/produtos/${produto.id_produto}`, {
                method: "DELETE",
                headers: headersAutenticados(false)
            });

            if (resposta.status === 401) {
                encerrarSessao();
                return;
            }

            const dados = await resposta.json().catch(() => ({}));
            if (!resposta.ok) {
                throw new Error(dados.mensagem || "Erro ao excluir produto.");
            }

            mostrarFeedback(`Produto "${produto.nome}" excluído com sucesso.`);
            await carregarProdutos();
        } catch (erro) {
            console.error("Erro ao excluir produto:", erro);
            mostrarFeedback(erro.message, "erro");
        }
    }

    function renderizarProdutos() {
        productsContainer.innerHTML = "";

        if (produtosCache.length === 0) {
            statusText.textContent = "Nenhum produto cadastrado";
            return;
        }

        statusText.textContent = `${produtosCache.length} produto${produtosCache.length > 1 ? "s" : ""} cadastrado${produtosCache.length > 1 ? "s" : ""}`;

        produtosCache.forEach((produto) => {
            const card = document.createElement("article");
            card.className = "product-card";

            const imgBox = document.createElement("div");
            imgBox.className = "product-img-box";

            const imagemPrincipal = produto.imagem_produto?.find((img) => img.principal) || produto.imagem_produto?.[0];
            if (imagemPrincipal) {
                const img = document.createElement("img");
                img.src = imagemPrincipal.url_imagem.startsWith("http")
                    ? imagemPrincipal.url_imagem
                    : `${API_ORIGEM}${imagemPrincipal.url_imagem}`;
                img.alt = produto.nome;
                imgBox.appendChild(img);
            } else {
                imgBox.textContent = "Sem foto";
            }

            const info = document.createElement("div");
            info.className = "info";

            const titulo = document.createElement("h2");
            titulo.textContent = produto.nome;

            const meta = document.createElement("div");
            meta.className = "meta-tags";

            const badgeCat = document.createElement("span");
            badgeCat.className = "meta-badge";
            badgeCat.textContent = produto.categoria?.nome || "Sem categoria";

            const badgeMarca = document.createElement("span");
            badgeMarca.className = "meta-badge";
            badgeMarca.textContent = produto.marca?.nome || "Sem marca";

            const badgeDisp = document.createElement("span");
            badgeDisp.className = `meta-badge ${produto.disponivel ? "disponivel" : "indisponivel"}`;
            badgeDisp.textContent = produto.disponivel ? "Disponível" : "Indisponível";

            meta.append(badgeCat, badgeMarca, badgeDisp);

            const desc = document.createElement("p");
            desc.className = "desc";
            desc.textContent = produto.descricao || "Sem descrição cadastrada.";

            const price = document.createElement("p");
            price.className = "price";
            price.textContent = formatarPrecoBRL(produto.preco);

            info.append(titulo, meta, desc, price);

            const actions = document.createElement("div");
            actions.className = "card-actions";

            const btnEdit = document.createElement("button");
            btnEdit.type = "button";
            btnEdit.className = "btn-edit";
            btnEdit.textContent = "Editar";
            btnEdit.addEventListener("click", () => iniciarEdicao(produto));

            const btnDelete = document.createElement("button");
            btnDelete.type = "button";
            btnDelete.className = "btn-delete";
            btnDelete.textContent = "Excluir";
            btnDelete.addEventListener("click", () => excluirProduto(produto));

            actions.append(btnEdit, btnDelete);
            card.append(imgBox, info, actions);
            productsContainer.appendChild(card);
        });
    }

    async function carregarProdutos() {
        try {
            const resposta = await fetch(`${API_BASE}/produtos?limit=100`);
            if (!resposta.ok) {
                throw new Error("Não foi possível carregar os produtos.");
            }
            const dados = await resposta.json();
            produtosCache = (dados.produtos || []).filter((p) => p.excluido_em === null);
            renderizarProdutos();
        } catch (erro) {
            console.error("Erro ao carregar produtos:", erro);
            statusText.textContent = "Erro ao conectar com a API.";
            mostrarFeedback("Não foi possível carregar a lista de produtos.", "erro");
        }
    }

    async function enviarImagemProduto(idProduto, arquivo, imagemPrincipalExistente = null) {
        const formData = new FormData();
        formData.append("imagem", arquivo);

        const endpoint = imagemPrincipalExistente
            ? `${API_BASE}/produtos/${idProduto}/imagens/${imagemPrincipalExistente.id_imagem}`
            : `${API_BASE}/produtos/${idProduto}/imagens`;

        const metodo = imagemPrincipalExistente ? "PUT" : "POST";

        const resposta = await fetch(endpoint, {
            method: metodo,
            headers: headersAutenticados(false),
            body: formData
        });

        if (resposta.status === 401) {
            encerrarSessao();
            return;
        }

        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
            throw new Error(dados.mensagem || "Produto salvo, mas ocorreu um erro ao enviar a imagem.");
        }
    }

    cadastroForm.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        ocultarFeedback();

        const nome = nomeProd.value.trim();
        const idCategoria = Number(categoriaProd.value);
        const idMarca = Number(marcaProd.value);
        const preco = converterPrecoParaNumero(precoProd.value);
        const disponivel = disponivelProd.value === "true";
        const especificacoes = especProd.value.trim() || null;
        const descricao = descProd.value.trim() || null;
        const arquivoImagem = inputFoto.files?.[0] || null;

        if (!nome) {
            mostrarFeedback("Informe o nome do produto.", "erro");
            return;
        }
        if (!Number.isInteger(idCategoria) || idCategoria <= 0) {
            mostrarFeedback("Selecione uma categoria válida.", "erro");
            return;
        }
        if (!Number.isInteger(idMarca) || idMarca <= 0) {
            mostrarFeedback("Selecione uma marca válida.", "erro");
            return;
        }
        if (!Number.isFinite(preco) || preco < 0) {
            mostrarFeedback("Informe um preço válido (ex: 4999,90).", "erro");
            return;
        }

        btnSalvar.disabled = true;
        btnSalvar.textContent = produtoEditando ? "Salvando..." : "Cadastrando...";

        const payload = {
            nome,
            descricao,
            preco,
            especificacoes,
            disponivel,
            id_categoria: idCategoria,
            id_marca: idMarca
        };

        try {
            const emEdicao = Boolean(produtoEditando);
            const url = emEdicao
                ? `${API_BASE}/produtos/${produtoEditando.id_produto}`
                : `${API_BASE}/produtos`;
            const metodo = emEdicao ? "PUT" : "POST";

            const resposta = await fetch(url, {
                method: metodo,
                headers: headersAutenticados(true),
                body: JSON.stringify(payload)
            });

            if (resposta.status === 401) {
                encerrarSessao();
                return;
            }

            const dados = await resposta.json().catch(() => ({}));
            if (!resposta.ok) {
                const detalhe = Array.isArray(dados.erros) ? ` (${dados.erros.join("; ")})` : "";
                throw new Error((dados.mensagem || "Erro ao salvar produto.") + detalhe);
            }

            const produtoSalvo = dados.produto;

            if (arquivoImagem && produtoSalvo?.id_produto) {
                const imgPrincipalAtual = emEdicao
                    ? (produtoEditando.imagem_produto?.find((img) => img.principal) || produtoEditando.imagem_produto?.[0] || null)
                    : null;

                await enviarImagemProduto(produtoSalvo.id_produto, arquivoImagem, imgPrincipalAtual);
            }

            resetarFormulario();
            mostrarLista();
            await carregarProdutos();
            mostrarFeedback(
                emEdicao
                    ? "Produto atualizado com sucesso!"
                    : "Produto cadastrado com sucesso!"
            );
        } catch (erro) {
            console.error("Erro ao salvar produto:", erro);
            mostrarFeedback(erro.message, "erro");
        } finally {
            btnSalvar.disabled = false;
            btnSalvar.textContent = produtoEditando ? "Salvar alterações" : "Cadastrar produto";
        }
    });

    // ================= LIXEIRA: RECUPERAR E EXCLUIR DEFINITIVAMENTE =================

    const PRAZO_LIXEIRA_DIAS = 10;
    const UM_DIA_MS = 24 * 60 * 60 * 1000;

    function diasRestantesLixeira(excluidoEm) {
        const prazoFinal = new Date(excluidoEm).getTime() + PRAZO_LIXEIRA_DIAS * UM_DIA_MS;
        return Math.max(Math.ceil((prazoFinal - Date.now()) / UM_DIA_MS), 0);
    }

    function formatarData(data) {
        return new Date(data).toLocaleDateString("pt-BR");
    }

    // Faz a requisição e trata os casos comuns (sessão expirada e erro da API)
    async function requisicaoLixeira(url, metodo, mensagemErro) {
        const resposta = await fetch(url, {
            method: metodo,
            headers: headersAutenticados(false)
        });

        if (resposta.status === 401) {
            encerrarSessao();
            return null;
        }

        const dados = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
            throw new Error(dados.mensagem || mensagemErro);
        }

        return dados;
    }

    function criarCardLixeira(produto) {
        const card = document.createElement("article");
        card.className = "product-card trash-card";

        const imgBox = document.createElement("div");
        imgBox.className = "product-img-box";

        const imagem = produto.imagem_produto?.find((img) => img.principal) || produto.imagem_produto?.[0];
        if (imagem) {
            const img = document.createElement("img");
            img.src = imagem.url_imagem.startsWith("http")
                ? imagem.url_imagem
                : `${API_ORIGEM}${imagem.url_imagem}`;
            img.alt = produto.nome;
            imgBox.appendChild(img);
        } else {
            imgBox.textContent = "Sem foto";
        }

        const info = document.createElement("div");
        info.className = "info";

        const titulo = document.createElement("h2");
        titulo.textContent = produto.nome;

        const meta = document.createElement("div");
        meta.className = "meta-tags";

        const badgeData = document.createElement("span");
        badgeData.className = "meta-badge";
        badgeData.textContent = `Excluído em ${formatarData(produto.excluido_em)}`;

        const dias = diasRestantesLixeira(produto.excluido_em);
        const badgePrazo = document.createElement("span");
        badgePrazo.className = `meta-badge ${dias <= 2 ? "indisponivel" : ""}`.trim();
        badgePrazo.textContent = dias === 1
            ? "Apagado definitivamente em 1 dia"
            : `Apagado definitivamente em ${dias} dias`;

        meta.append(badgeData, badgePrazo);

        const price = document.createElement("p");
        price.className = "price";
        price.textContent = formatarPrecoBRL(produto.preco);

        info.append(titulo, meta, price);

        const actions = document.createElement("div");
        actions.className = "card-actions";

        const btnRecuperar = document.createElement("button");
        btnRecuperar.type = "button";
        btnRecuperar.className = "btn-edit";
        btnRecuperar.textContent = "Recuperar";
        btnRecuperar.disabled = produto.recuperavel === false;
        btnRecuperar.addEventListener("click", () => recuperarProdutoLixeira(produto, btnRecuperar));

        const btnApagar = document.createElement("button");
        btnApagar.type = "button";
        btnApagar.className = "btn-delete";
        btnApagar.textContent = "Excluir definitivamente";
        btnApagar.addEventListener("click", () => excluirDefinitivamente(produto, btnApagar));

        actions.append(btnRecuperar, btnApagar);
        card.append(imgBox, info, actions);

        return card;
    }

    async function carregarLixeira() {
        trashStatus.textContent = "Carregando produtos excluídos...";
        trashContainer.replaceChildren();

        try {
            const produtos = await requisicaoLixeira(
                `${API_BASE}/produtos/excluidos`,
                "GET",
                "Não foi possível carregar a lixeira."
            );

            if (produtos === null) return;

            if (produtos.length === 0) {
                trashStatus.textContent = "A lixeira está vazia";
                return;
            }

            trashStatus.textContent = `${produtos.length} produto${produtos.length > 1 ? "s" : ""} na lixeira`;
            trashContainer.replaceChildren(...produtos.map(criarCardLixeira));
        } catch (erro) {
            console.error("Erro ao carregar lixeira:", erro);
            trashStatus.textContent = "Erro ao conectar com a API.";
            mostrarFeedback(erro.message, "erro");
        }
    }

    async function recuperarProdutoLixeira(produto, botao) {
        ocultarFeedback();
        botao.disabled = true;

        try {
            const dados = await requisicaoLixeira(
                `${API_BASE}/produtos/${produto.id_produto}/recuperar`,
                "PATCH",
                "Erro ao recuperar produto."
            );

            if (dados === null) return;

            await carregarLixeira();
            await carregarProdutos();
            mostrarFeedback(`Produto "${produto.nome}" recuperado com sucesso. Ele voltou para a lista de produtos.`);
        } catch (erro) {
            console.error("Erro ao recuperar produto:", erro);
            mostrarFeedback(erro.message, "erro");
            botao.disabled = false;
        }
    }

    async function excluirDefinitivamente(produto, botao) {
        const confirmar = window.confirm(
            `Excluir DEFINITIVAMENTE o produto "${produto.nome}"?\n\n` +
            "Esta ação não pode ser desfeita: o produto e suas imagens serão apagados permanentemente."
        );
        if (!confirmar) return;

        ocultarFeedback();
        botao.disabled = true;

        try {
            const dados = await requisicaoLixeira(
                `${API_BASE}/produtos/${produto.id_produto}/definitivo`,
                "DELETE",
                "Erro ao excluir produto definitivamente."
            );

            if (dados === null) return;

            await carregarLixeira();
            mostrarFeedback(`Produto "${produto.nome}" excluído definitivamente.`);
        } catch (erro) {
            console.error("Erro ao excluir produto definitivamente:", erro);
            mostrarFeedback(erro.message, "erro");
            botao.disabled = false;
        }
    }

    menuLixeira.addEventListener("click", () => {
        ocultarFeedback();
        mostrarTela(viewTrash, menuLixeira);
        carregarLixeira();
    });

    await carregarCategoriasEMarcas();
    await carregarProdutos();

    const viewInicial = new URLSearchParams(window.location.search).get("view");
    if (viewInicial === "categories") {
        mostrarTela(viewCategories, menuCategorias);
    } else if (viewInicial === "brands") {
        mostrarTela(viewBrands, menuMarcas);
    }
});
