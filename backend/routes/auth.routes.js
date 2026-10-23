const express = require("express");

const authController = require("../controller/auth.controller");

const requireAuth = require("../midleware/requireAuth");

const router = express.Router();

router.post("/login",authController.login);

router.get("/me",requireAuth,authController.getMe);

router.post("/logout",requireAuth,authController.logout);

module.exports = router;