import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";
import { fileTypeFromFile } from "file-type";
import { unlink } from "node:fs/promises";

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "uploads/produtos");
    },

    filename: (req, file, cb) => {
        const extensao = path.extname(file.originalname).toLowerCase();
        const nomeArquivo = `${crypto.randomUUID()}${extensao}`;

        cb(null, nomeArquivo);
    }
});

// Primeira validação: MIME informado no envio
const fileFilter = (req, file, cb) => {
    const formatosPermitidos = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (formatosPermitidos.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Formato de imagem não permitido"));
    }
};

// Configuração do Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024
    }
});

// Segunda validação: conteúdo real do arquivo
async function validarConteudoImagem(req, res, next) {
    if (!req.file) {
        return res.status(400).json({
            mensagem: "Nenhuma imagem foi enviada"
        });
    }

    try {
        const tipoArquivo = await fileTypeFromFile(req.file.path);

        const formatosPermitidos = {
            "image/jpeg": ["jpg", "jpeg"],
            "image/png": ["png"],
            "image/webp": ["webp"]
        };

        const extensoesPermitidas = formatosPermitidos[tipoArquivo?.mime];

        const extensaoOriginal = path
            .extname(req.file.originalname)
            .slice(1)
            .toLowerCase();

        const conteudoValido =
            extensoesPermitidas &&
            extensoesPermitidas.includes(extensaoOriginal) &&
            req.file.mimetype === tipoArquivo.mime;

        if (!conteudoValido) {
            await unlink(req.file.path);

            return res.status(400).json({
                mensagem: "O conteúdo do arquivo não corresponde a uma imagem válida ou ao formato informado"
            });
        }

        next();

    } catch (error) {
        console.error("Erro ao validar imagem:", error);

        try {
            await unlink(req.file.path);
        } catch (erroArquivo) {
            console.error("Erro ao remover arquivo:", erroArquivo);
        }

        return res.status(500).json({
            mensagem: "Erro ao validar o arquivo enviado"
        });
    }
}

export {
    validarConteudoImagem
};

export default upload;