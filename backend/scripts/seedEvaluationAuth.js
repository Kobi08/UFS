import "dotenv/config";
import argon2 from "argon2";
import { prisma } from "../database/prisma.js";

const email = process.env.UNICORE_EVAL_EMAIL?.trim().toLowerCase();
const password = process.env.UNICORE_EVAL_PASSWORD;
const orgName = process.env.UNICORE_EVAL_ORGANIZATION || "UniCore Evaluation Organization";
const role = process.env.UNICORE_EVAL_ROLE || "ASSET_MANAGER";
const allowedRoles = new Set(["STANDARD_USER","TECHNICIAN","SUPERVISOR","ASSET_MANAGER","ADMINISTRATOR"]);

async function main() {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error("Configure DATABASE_URL in backend/.env.");
    const db = new URL(databaseUrl);
    const isLocal = ["localhost", "127.0.0.1"].includes(db.hostname);
    const isDev = db.pathname === "/unicore_dev";
    const isOptedInTest = db.pathname === "/unicore_test" &&
        process.env.UNICORE_EVAL_ALLOW_TEST_DB === "YES";

    // Never seed a remote database, production, or an unapproved database name.
    // unicore_test is allowed only when explicitly opted in for evaluation.
    if (process.env.NODE_ENV === "production" ||
        !isLocal || db.searchParams.get("schema") !== "public" ||
        !(isDev || isOptedInTest)) {
        throw new Error(
            "Seed is limited to local unicore_dev, or local unicore_test " +
            "with UNICORE_EVAL_ALLOW_TEST_DB=YES (schema=public)."
        );
    }
    console.log("Evaluation seed target:", db.pathname.slice(1),
        "on", db.hostname, "(schema=public)");
    if (!email || !/^\S+@\S+\.\S+$/.test(email))
        throw new Error("Configure a synthetic UNICORE_EVAL_EMAIL.");
    if (!password || password.length < 12)
        throw new Error("UNICORE_EVAL_PASSWORD must be at least 12 characters.");
    if (!allowedRoles.has(role)) throw new Error("Invalid UNICORE_EVAL_ROLE.");

    const existing = await prisma.user.findUnique({where:{email},select:{id:true}});
    if (existing) { console.log("Account already exists; no records modified."); return; }
    let org = await prisma.organization.findFirst({
        where:{name:orgName,status:"ACTIVE"},select:{id:true}
    });
    if (!org) org = await prisma.organization.create({
        data:{name:orgName,type:"UNIVERSITY",status:"ACTIVE"},select:{id:true}
    });
    await prisma.user.create({data:{
        name:"Synthetic Evaluation User",email,
        passwordHash:await argon2.hash(password),
        organizationId:org.id,role,status:"ACTIVE"
    }});
    console.log("Created synthetic local evaluation user. Credentials not displayed.");
}
main().catch(e=>{console.error("Seed failed:",e.message);process.exitCode=1;})
    .finally(async()=>{await prisma.$disconnect();});
