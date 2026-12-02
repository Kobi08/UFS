import "dotenv/config";
import { prisma } from "../database/prisma.js";

async function main() {
    const u = new URL(process.env.DATABASE_URL || "postgresql://invalid@invalid/invalid");
    if (process.env.NODE_ENV === "production" ||
        !["localhost", "127.0.0.1"].includes(u.hostname) ||
        u.searchParams.get("schema") !== "public" ||
        !(u.pathname === "/unicore_dev" ||
          (u.pathname === "/unicore_test" &&
           process.env.UNICORE_EVAL_ALLOW_TEST_DB === "YES"))) {
        throw new Error("Refusing to seed: use opted-in local unicore_dev/unicore_test only.");
    }
    const email = process.env.UNICORE_EVAL_EMAIL?.trim().toLowerCase();
    if (!email) throw new Error("Configure synthetic UNICORE_EVAL_EMAIL.");
    const user = await prisma.user.findUnique({
        where: { email },
        select: { organizationId: true, status: true }
    });
    if (!user || user.status !== "ACTIVE") {
        throw new Error("Synthetic evaluation account not found or inactive. Run eval:seed first.");
    }
    const organizationId = user.organizationId;
    const categoryNames = ["Measurement equipment", "Fabrication", "Computing"];
    const locationNames = ["Electronics Laboratory", "Fabrication Workshop", "Instrument Store"];
    const categories = {};
    const locations = {};
    for (const name of categoryNames) {
        categories[name] = await prisma.assetCategory.upsert({
            where: { organizationId_name: { organizationId, name } },
            create: { organizationId, name }, update: {}
        });
    }
    for (const name of locationNames) {
        locations[name] = await prisma.location.upsert({
            where: { organizationId_name: { organizationId, name } },
            create: { organizationId, name }, update: {}
        });
    }
    const sampleAssets = [
        { assetCode: "LAB-OSC-001", name: "Digital oscilloscope",
          category: "Measurement equipment", location: "Electronics Laboratory",
          operationalStatus: "OPERATIONAL" },
        { assetCode: "LAB-PRN-002", name: "3D printer",
          category: "Fabrication", location: "Fabrication Workshop",
          operationalStatus: "UNDER_MAINTENANCE" },
        { assetCode: "LAB-PSU-003", name: "Bench power supply",
          category: "Measurement equipment", location: "Electronics Laboratory",
          operationalStatus: "OPERATIONAL" }
    ];
    for (const a of sampleAssets) {
        await prisma.asset.upsert({
            where: { organizationId_assetCode: { organizationId, assetCode: a.assetCode } },
            update: {},
            create: {
                organizationId, assetCode: a.assetCode, name: a.name,
                categoryId: categories[a.category].id,
                locationId: locations[a.location].id,
                operationalStatus: a.operationalStatus
            }
        });
    }
    console.log("Local evaluation organization seeded: 3 categories, 3 locations, 3 example assets.");
    console.log("Existing matching records were preserved.");
}
main().catch(error => {
    console.error("Asset seed failed:", error.message);
    process.exitCode = 1;
}).finally(async () => prisma.$disconnect());
