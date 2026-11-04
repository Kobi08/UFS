// ./ this is used to loads our own local module
import { app } from "./app.js";
import { getJwtSecret } from "./config/jwt.config.js";

const PORT = 3000;
//the server refuses to start with a missing or weak signing secret
getJwtSecret();

// ============Starting the server===============
app.listen(PORT, function () {
  console.log(`server running at localhost ${PORT}`);
});