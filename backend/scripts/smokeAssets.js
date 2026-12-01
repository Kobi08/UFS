import "dotenv/config";
import { randomUUID } from "node:crypto";

const base = process.env.UNICORE_EVAL_API_URL || "http://localhost:3000";
const email = process.env.UNICORE_EVAL_EMAIL;
const password = process.env.UNICORE_EVAL_PASSWORD;

async function api(path, { method = "GET", body, token } = {}) {
    const response = await fetch(base + path, {
        method,
        headers: {
            ...(body ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: "Bearer " + token } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
    });
    return { status: response.status, json: await response.json() };
}
function verify(name, result, good) {
    if (!good) throw new Error(name + " failed: " + result.status + " " +
        (result.json?.error?.code || "unexpected response"));
    console.log("PASS " + name);
}
async function main() {
    if (!email || !password) throw new Error("Set UNICORE_EVAL_EMAIL and UNICORE_EVAL_PASSWORD.");
    const login = await api("/api/v1/auth/login", { method: "POST", body: { email, password } });
    const token = login.json?.data?.accessToken;
    verify("login", login, login.status === 200 && !!token);
    const options = await api("/api/v1/assets/options", { token });
    const cat = options.json?.data?.categories?.[0]?.id;
    const loc = options.json?.data?.locations?.[0]?.id;
    verify("organization-scoped options", options, options.status === 200 && !!cat && !!loc);
    const code = "EVAL-" + randomUUID().slice(0, 8).toUpperCase();
    const item = { assetCode: code, name: "Mid-evaluation meter", categoryId: cat,
        locationId: loc, operationalStatus: "OPERATIONAL" };
    const created = await api("/api/v1/assets", { method: "POST", token, body: item });
    const id = created.json?.data?.id;
    verify("POST real asset", created, created.status === 201 && !!id);
    const details = await api("/api/v1/assets/" + id, { token });
    verify("GET real details", details,
        details.status === 200 && details.json?.data?.assetCode === code);
    const list = await api("/api/v1/assets?search=" + code, { token });
    verify("GET real filtered list", list,
        list.status === 200 && list.json?.data?.some(a => a.id === id));
    const duplicate = await api("/api/v1/assets", { method: "POST", token, body: item });
    verify("duplicate code rejected", duplicate,
        duplicate.status === 409 && duplicate.json?.error?.code === "ASSET_CODE_CONFLICT");
    console.log("ASSET SMOKE PASSED. Created synthetic asset " + code +
        " in your local test organization.");
}
main().catch(error => {
    console.error("ASSET SMOKE FAILED:", error.message);
    process.exitCode = 1;
});
