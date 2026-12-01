import "dotenv/config";
const base = process.env.UNICORE_EVAL_API_URL || "http://localhost:3000";
const email=process.env.UNICORE_EVAL_EMAIL, password=process.env.UNICORE_EVAL_PASSWORD;
async function request(path,{method="GET",token,body}={}) {
    const response=await fetch(base+path,{
        method,
        headers:{
            ...(body?{"Content-Type":"application/json"}:{}),
            ...(token?{Authorization:"Bearer "+token}:{})
        },
        ...(body?{body:JSON.stringify(body)}:{})
    });
    return {status:response.status,data:await response.json()};
}
function assert(label,pass,result){
    if (!pass) throw new Error(label+" failed: HTTP "+result.status+", "+
        (result.data?.error?.code||"invalid response"));
    console.log("PASS "+label);
}
async function main() {
    if (!email || !password) throw new Error("Set UNICORE_EVAL_EMAIL and UNICORE_EVAL_PASSWORD.");
    const health=await request("/api/v1/health");
    assert("health",health.status===200&&health.data?.status==="active",health);
    const login=await request("/api/v1/auth/login",{method:"POST",body:{email,password}});
    const token=login.data?.data?.accessToken;
    assert("PostgreSQL login",login.status===200&&typeof token==="string",login);
    const me=await request("/api/v1/auth/me",{token});
    assert("current organization profile",me.status===200&&!!me.data?.data?.activeOrganization?.id,me);
    const logout=await request("/api/v1/auth/logout",{method:"POST",token});
    assert("logout",logout.status===200,logout);
    const revoked=await request("/api/v1/auth/me",{token});
    assert("revoked token rejected",revoked.status===401,revoked);
    console.log("AUTH SMOKE PASSED. Asset persistence was not tested.");
}
main().catch(e=>{console.error("AUTH SMOKE FAILED:",e.message);process.exitCode=1;});
