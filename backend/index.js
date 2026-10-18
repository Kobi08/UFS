const express = require("express");

const app = express();

app.get("/api/v1/health",function(req,res){
      res.json({
        status: "active",
        service : "unicore-backend"
      });
});

app.listen(3000,function(){
  console.log("server running at localhost 3000");
});