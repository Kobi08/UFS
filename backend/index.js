// ./ this is used to loads our own local module
const app = require("./app");

const PORT = 3000;

// ============Starting the server===============
app.listen(PORT,function(){
  console.log(`server running at localhost ${PORT}`);
});