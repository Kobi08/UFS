export const ROLES = Object.freeze({
    STANDARD_USER: "STANDARD_USER",
    TECHNICIAN: "TECHNICIAN",
    SUPERVISOR: "SUPERVISOR",
    ASSET_MANAGER: "ASSET_MANAGER",
    ADMINISTRATOR: "ADMINISTRATOR"
});

export const PERMISSIONS = Object.freeze({
    VIEW_ASSETS: "assets:view",
    CREATE_ASSETS: "assets:create",
    EDIT_ASSETS: "assets:edit"
});

const rolePermissions = {
    [ROLES.STANDARD_USER]: [
        PERMISSIONS.VIEW_ASSETS
    ],

    [ROLES.TECHNICIAN]: [
        PERMISSIONS.VIEW_ASSETS
    ],

    [ROLES.SUPERVISOR]: [
        PERMISSIONS.VIEW_ASSETS
    ],

    [ROLES.ASSET_MANAGER]: [
        PERMISSIONS.VIEW_ASSETS,
        PERMISSIONS.CREATE_ASSETS,
        PERMISSIONS.EDIT_ASSETS
    ],

    [ROLES.ADMINISTRATOR]: [
        PERMISSIONS.VIEW_ASSETS,
        PERMISSIONS.CREATE_ASSETS,
        PERMISSIONS.EDIT_ASSETS
    ]
};

export function hasPermission(role, permission) {
    return rolePermissions[role]?.includes(permission) ?? false;
}
