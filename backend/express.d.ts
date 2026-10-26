import "express";

declare global {
    namespace Express {
        interface Request {
            user: {
                id: string;
                organizationId: string;
                role: string;
            };

            auth: {
                jti: string;
                exp: number;
            };
        }
    }
}

export {};