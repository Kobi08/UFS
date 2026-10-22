function requireAuth(req,res,next){

    if(!req.user){
        return res.status(401).json({
            error: {
                code: "AUTHENTICATION_REQUIRED",
                message: "Authentication is required to access assets."
            }
        });
    }

    next();
}

module.exports = requireAuth;