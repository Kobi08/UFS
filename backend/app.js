// ====== defining application=========
const express = require("express");

const assetsRouter = require("./routes/assets.routes");

const authRouter = require("./routes/auth.routes")

const app = express();

app.get("/api/v1/health", function(req,res){
    res.json({
        status : "active",
        service : "unicore-backend"
    });
});

app.use("/api/v1/assets",assetsRouter);
app.use("/api/v1/auth",authRouter);



// creates an object and export it so that others can use it

module.exports=app;

