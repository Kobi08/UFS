export function createAssetController({ assetService }) {
    return {
        async listAssets(req, res, next) {
            try {
                const result = await assetService.listAssets({
                    auth: { organizationId: req.user?.organizationId },
                    query: res.locals.validatedQuery
                });
                return res.status(200).json(result);
            } catch (error) { return next(error); }
        },
        async createAsset(req, res, next) {
            try {
                const asset = await assetService.createAsset({
                    auth: {
                        userId: req.user?.id,
                        organizationId: req.user?.organizationId,
                        role: req.user?.role
                    },
                    data: req.body
                });
                return res.status(201).json({ data: asset });
            } catch (error) { return next(error); }
        },
        async getAssetById(req, res, next) {
            try {
                const asset = await assetService.getAssetById({
                    auth: { organizationId: req.user?.organizationId },
                    assetId: res.locals.validatedParams.assetId
                });
                return res.status(200).json({ data: asset });
            } catch (error) { return next(error); }
        },
        async listAssetOptions(req, res, next) {
            try {
                const options = await assetService.listAssetOptions({
                    auth: { organizationId: req.user?.organizationId }
                });
                return res.status(200).json({ data: options });
            } catch (error) { return next(error); }
        }
    };
}
