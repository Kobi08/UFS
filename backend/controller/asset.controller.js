export function createAssetController({ assetService }) {
    return {
        async getPublicAssetByQrToken(req, res, next) {
            try {
                const asset = await assetService.getPublicAssetByQrToken({
                    qrToken: res.locals.validatedParams.qrToken
                });
                return res.status(200)
                    .set("Cache-Control", "no-store")
                    .set("X-Content-Type-Options", "nosniff")
                    .json({ data: asset });
            } catch (error) { return next(error); }
        },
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
        async updateAsset(req, res, next) {
            try {
                const asset = await assetService.updateAsset({
                    auth: {
                        userId: req.user?.id,
                        organizationId: req.user?.organizationId,
                        role: req.user?.role
                    },
                    assetId: res.locals.validatedParams.assetId,
                    data: req.body
                });
                return res.status(200).json({ data: asset });
            } catch (error) { return next(error); }
        },
        async updateAssetStatus(req, res, next) {
            try {
                const asset = await assetService.updateAssetStatus({
                    auth: {
                        userId: req.user?.id,
                        organizationId: req.user?.organizationId,
                        role: req.user?.role
                    },
                    assetId: res.locals.validatedParams.assetId,
                    operationalStatus: req.body.operationalStatus
                });
                return res.status(200).json({ data: asset });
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
        async putAssetImage(req, res, next) {
            try {
                const asset = await assetService.replaceAssetImage({
                    auth: {
                        userId: req.user?.id,
                        organizationId: req.user?.organizationId,
                        role: req.user?.role
                    },
                    assetId: res.locals.validatedParams.assetId,
                    data: req.body,
                    contentType: req.get("Content-Type")
                });
                return res.status(200).json({ data: asset });
            } catch (error) { return next(error); }
        },
        async getAssetImage(req, res, next) {
            try {
                const image = await assetService.readAssetImage({
                    auth: { organizationId: req.user?.organizationId },
                    assetId: res.locals.validatedParams.assetId
                });
                return res.status(200)
                    .set("Cache-Control", "private, no-store")
                    .set("X-Content-Type-Options", "nosniff")
                    .type(image.mimeType)
                    .send(image.data);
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
