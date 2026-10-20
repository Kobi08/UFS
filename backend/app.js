// ====== defining application=========
const express = require("express")

const app = express();

app.get("/api/v1/health", function(req,res){
    res.json({
        status : "active",
        service : "unicore-backend"
    });
});

// creates an object and export it so that others can use it

module.exports=app;

