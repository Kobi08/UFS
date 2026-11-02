export function listAssets(req,res){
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


//factory function


export function createAssetController({ assetService }) {

    return {
        async listAssets(req, res, next) {
            try {
                const result = await assetService.listAssets({
                    auth: {
                        organizationId: req.user?.organizationId
                    },
                    query: res.locals.validatedQuery
                });

                return res.status(200).json(result);

            } catch (error) {
                return next(error);
            }
        }
    };
}



