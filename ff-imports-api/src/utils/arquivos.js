import { unlink } from "node:fs/promises";
import path from "node:path";

// Remove da pasta uploads/produtos os arquivos das URLs informadas
// (ex.: "/uploads/produtos/abc.jpg"). Arquivos que já não existem são ignorados.
async function removerArquivosUpload(urls) {
    for (const url of urls) {
        if (!url) continue;

        const caminho = path.join(
            process.cwd(),
            "uploads",
            "produtos",
            path.basename(url)
        );

        try {
            await unlink(caminho);
        } catch (error) {
            if (error.code !== "ENOENT") {
                console.error("Erro ao remover arquivo:", error);
            }
        }
    }
}

export {
    removerArquivosUpload
};
