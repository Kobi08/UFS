// ./ this is used to loads our own local module
import { app } from "./app.js";

const PORT = 3000;

// ============Starting the server===============
app.listen(PORT, function () {
  console.log(`server running at localhost ${PORT}`);
});