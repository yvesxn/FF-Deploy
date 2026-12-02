import "dotenv/config";
import app from "./app.js";
import { iniciarLimpezaLixeira } from "./jobs/limpezaLixeira.js";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);

    // Apaga automaticamente os produtos com mais de 10 dias na lixeira
    iniciarLimpezaLixeira();
});