import "dotenv/config";
import mariadb from "mariadb";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.ts";

const dbUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;

const host = process.env.DB_HOST || dbUrl?.hostname || "localhost";
const port = Number(process.env.DB_PORT || dbUrl?.port || 3306);
const user = process.env.DB_USER || decodeURIComponent(dbUrl?.username || "root");
const password = process.env.DB_PASSWORD || decodeURIComponent(dbUrl?.password || "");
const database = process.env.DB_NAME || dbUrl?.pathname.replace(/^\//, "") || "ffimports";

console.log("[DB Config] Host:", host, "| Port:", port, "| User:", user, "| DB:", database);

// Teste direto para revelar o erro real (ETIMEDOUT, ECONNREFUSED, Access denied, etc.)
mariadb.createConnection({
    host,
    port,
    user,
    password,
    database,
    connectTimeout: 10000,
    allowPublicKeyRetrieval: true
}).then(async (conn) => {
    console.log("[DB Teste] Conexao direta OK!");
    await conn.end();
}).catch((err) => {
    console.error("[DB Teste] ERRO REAL DE CONEXAO:", err.code, err.errno, err.message);
});

const adapter = new PrismaMariaDb({
    host,
    port,
    user,
    password,
    database,
    connectionLimit: 2,
    acquireTimeout: 20000,
    connectTimeout: 15000,
    allowPublicKeyRetrieval: true
});

const prisma = new PrismaClient({
    adapter,
    transactionOptions: {
        maxWait: 15000,
        timeout: 20000
    }
});

export default prisma;