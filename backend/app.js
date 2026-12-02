import express from "express"
import { assetsRoutes } from "./routes/assets.routes.js"
import { publicAssetRoutes } from "./routes/publicAssets.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import { notFoundHandler } from "./midleware/notFound.middleware.js";
import { errorHandler } from "./midleware/error.middleware.js";


export const app = express();
app.use(express.json());

app.get("/api/v1/health", function (req, res) {
    res.json({
        status: "active",
        service: "unicore-backend"
    });
});

app.use("/api/v1/assets", assetsRoutes);
app.use("/api/v1/public/assets", publicAssetRoutes);
app.use("/api/v1/auth", authRoutes);

///////////////////////////////
app.use(notFoundHandler);
app.use(errorHandler);





