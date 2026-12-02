import { apagarProdutosExpirados } from "../services/produtoServices.js";

// De quanto em quanto tempo a lixeira é verificada (1 hora)
const INTERVALO_LIMPEZA_MS = 60 * 60 * 1000;

// Apaga definitivamente os produtos que estão na lixeira há mais de 10 dias
async function limparLixeira() {
    try {
        const total = await apagarProdutosExpirados();

        if (total > 0) {
            console.log(`Lixeira: ${total} produto(s) apagado(s) definitivamente por prazo expirado.`);
        }
    } catch (error) {
        console.error("Erro na limpeza automática da lixeira:", error);
    }
}

// Roda uma vez ao subir o servidor e depois a cada intervalo
function iniciarLimpezaLixeira() {
    limparLixeira();
    setInterval(limparLixeira, INTERVALO_LIMPEZA_MS);
}

export {
    iniciarLimpezaLixeira
};
