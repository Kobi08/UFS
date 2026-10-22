function listAssets(req,res){
    return res.status(200).json({
            data: [],
            meta: {
            page: 1,
            limit: 10,
            total: 0,
            totalPages: 0
            }

    });
}

module.exports = {listAssets};