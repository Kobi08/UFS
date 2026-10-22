const express = require("express");
const requireAuth = require("../midleware/requireAuth");

const assetsController = require("../controller/assets.controller");

const router = express.Router();

router.get("/",requireAuth,assetsController.listAssets);

module.exports = router;