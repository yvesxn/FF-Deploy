import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../generated/prisma/client.ts";

const dbUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;

const adapter = new PrismaMariaDb({
    host: process.env.DB_HOST || dbUrl?.hostname || "localhost",
    port: Number(process.env.DB_PORT || dbUrl?.port || 3306),
    user: process.env.DB_USER || decodeURIComponent(dbUrl?.username || "root"),
    password: process.env.DB_PASSWORD || decodeURIComponent(dbUrl?.password || ""),
    database: process.env.DB_NAME || dbUrl?.pathname.replace(/^\//, "") || "ffimports",
    connectionLimit: 5,
    connectTimeout: 20000,
    ssl: process.env.DB_HOST || dbUrl ? { rejectUnauthorized: false } : false
});

const prisma = new PrismaClient({
    adapter
});

export default prisma;