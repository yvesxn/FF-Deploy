import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.ts";

const dbUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;

const host = process.env.DB_HOST || dbUrl?.hostname || "localhost";
const port = Number(process.env.DB_PORT || dbUrl?.port || 3306);
const user = process.env.DB_USER || decodeURIComponent(dbUrl?.username || "root");
const password = process.env.DB_PASSWORD || decodeURIComponent(dbUrl?.password || "");
const database = process.env.DB_NAME || dbUrl?.pathname.replace(/^\//, "") || "ffimports";

console.log("[DB Config] Tentando conectar em:", {
    host,
    port,
    user,
    database,
    temSenha: Boolean(password)
});

const adapter = new PrismaMariaDb({
    host,
    port,
    user,
    password,
    database,
    connectionLimit: 3,
    acquireTimeout: 25000,
    connectTimeout: 20000,
    allowPublicKeyRetrieval: true
});

const prisma = new PrismaClient({
    adapter
});

export default prisma;