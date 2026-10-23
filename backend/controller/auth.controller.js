const { get } = require("../app");

function sendNotImplemented(res){
    return res.status(501).json({
        error: {
            code: "NOT_IMPLEMENTED",
            message: "Authentication is not implemented yet."
        }
    });
}

function login(req,res){
    return sendNotImplemented(res);
}

function getMe(req,res){
    return sendNotImplemented(res);
}

function logout(req,res){
    return sendNotImplemented(res);
}

module.exports={
    login,getMe,logout
};