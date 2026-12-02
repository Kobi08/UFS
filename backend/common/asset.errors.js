
export class DuplicateAssetCodeError extends Error {
    constructor() {
        super("Asset code already exists in this organization.");
        this.name = "DuplicateAssetCodeError";
    }
}
