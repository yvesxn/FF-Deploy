const API_LOGIN_URL = "https://ff-imports.onrender.com/api/auth/login";

const TOKEN_KEY = "ff_admin_token";
const USER_KEY = "ff_admin_user";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");
    const inputEmail = document.getElementById("email");
    const inputSenha = document.getElementById("senha");
    const btnEntrar = document.getElementById("btn-entrar");
    const linkEsqueci = document.getElementById("forgot-password");

    const modalOverlay = document.getElementById("modal-overlay");
    const modal = document.getElementById("modal");
    const modalIcon = document.getElementById("modal-icon");
    const modalTitulo = document.getElementById("modal-titulo");
    const modalMensagem = document.getElementById("modal-mensagem");
    const modalButton = document.getElementById("modal-button");

    const tokenExistente = localStorage.getItem(TOKEN_KEY);

    if (tokenExistente) {
        window.location.href = "painel-administrativo.html";
        return;
    }

    function abrirModal(tipo, titulo, mensagem, icone, textoBotao = "Entendi") {

        modal.className = `modal ${tipo}`;

        modalIcon.textContent = icone;
        modalTitulo.textContent = titulo;
        modalMensagem.textContent = mensagem;
        modalButton.textContent = textoBotao;

        modalOverlay.hidden = false;

        modalButton.focus();
    }

    function fecharModal() {
        modalOverlay.hidden = true;
    }

    modalButton.addEventListener("click", () => {
        fecharModal();
    });

    modalOverlay.addEventListener("click", (evento) => {
        if (evento.target === modalOverlay) {
            fecharModal();
        }
    });

    document.addEventListener("keydown", (evento) => {
        if (evento.key === "Escape" && !modalOverlay.hidden) {
            fecharModal();
        }
    });

    linkEsqueci.addEventListener("click", (evento) => {

        evento.preventDefault();

        abrirModal(
            "info",
            "Recuperação de senha",
            "Entre em contato com o suporte técnico da F&F Imports para redefinir sua senha.",
            "i",
            "Entendi"
        );

    });

    form.addEventListener("submit", async (evento) => {

        evento.preventDefault();

        const email = inputEmail.value.trim();
        const senha = inputSenha.value;

        if (!email || !senha) {

            abrirModal(
                "preenchimento",
                "Campos obrigatórios",
                "Por favor, preencha o e-mail e a senha para continuar.",
                "!",
                "Preencher"
            );

            if (!email) {
                inputEmail.focus();
            } else {
                inputSenha.focus();
            }

            return;
        }

        const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

        if (!emailValido) {

            abrirModal(
                "erro",
                "E-mail inválido",
                "Digite um endereço de e-mail válido.",
                "✕",
                "Corrigir"
            );

            inputEmail.focus();
            return;
        }

        btnEntrar.disabled = true;
        btnEntrar.textContent = "Entrando...";

        try {
            const resposta = await fetch(API_LOGIN_URL, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email,
                    senha
                })
            });

            const dados = await resposta.json().catch(() => ({}));

            if (!resposta.ok) {

                throw new Error(
                    dados.mensagem || "E-mail ou senha inválidos."
                );
            }

            // Verifica se a API retornou token
            if (!dados.token) {

                throw new Error(
                    "Não foi possível autenticar. Resposta inválida do servidor."
                );
            }

            localStorage.setItem(TOKEN_KEY, dados.token);

            if (dados.administrador) {
                localStorage.setItem(
                    USER_KEY,
                    JSON.stringify(dados.administrador)
                );
            }

            abrirModal(
                "sucesso",
                "Login realizado!",
                "Autenticação concluída com sucesso. Você será redirecionado para o painel administrativo.",
                "✓",
                "Acessar painel"
            );

            // Redirecionamento após fechar ou aguardar
            modalButton.onclick = () => {
                window.location.href = "painel-administrativo.html";
            };

            setTimeout(() => {
                window.location.href = "painel-administrativo.html";
            }, 1500);

        } catch (erro) {

            console.error("Erro no login:", erro);

            // ============================
            // MODAL DE ERRO
            // ============================

            let mensagemErro;

            if (erro.message === "Failed to fetch") {

                mensagemErro =
                    "Não foi possível conectar ao servidor da API. Verifique se o servidor está funcionando.";

            } else {

                mensagemErro = erro.message;
            }

            abrirModal(
                "erro",
                "Não foi possível entrar",
                mensagemErro,
                "✕",
                "Tentar novamente"
            );

        } finally {

            btnEntrar.disabled = false;
            btnEntrar.textContent = "Entrar";

        }

    });

});