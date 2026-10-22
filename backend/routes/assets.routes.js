const express = require("express");

const router = express.Router();

router.get("/", (req,res) => {
     res.status(401).json({
        error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication is required to access assets."
        }
     })
});

module.exports = router;