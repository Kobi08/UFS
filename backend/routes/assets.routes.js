const express = require("express");
const requireAuth = require("../midleware/requireAuth");

const router = express.Router();

router.get("/",requireAuth,(req,res) => {
    //Temporary response until database integration
    res.json({
        data: [],
        meta: {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0
        }
    })
});

module.exports = router;