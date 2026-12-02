import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.ts";

const dbUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;

const host = process.env.DB_HOST || dbUrl?.hostname || "localhost";
const port = Number(process.env.DB_PORT || dbUrl?.port || 3306);
const user = process.env.DB_USER || decodeURIComponent(dbUrl?.username || "root");
const password = process.env.DB_PASSWORD || decodeURIComponent(dbUrl?.password || "");
const database = process.env.DB_NAME || dbUrl?.pathname.replace(/^\//, "") || "ffimports";

const adapter = new PrismaMariaDb({
    host,
    port,
    user,
    password,
    database,
    connectionLimit: 3,
    acquireTimeout: 30000,
    connectTimeout: 25000,
    allowPublicKeyRetrieval: true
});

const prisma = new PrismaClient({
    adapter,
    transactionOptions: {
        maxWait: 15000, // espera até 15s para iniciar a transação
        timeout: 20000  // permite até 20s para a consulta finalizar
    }
});

export default prisma;