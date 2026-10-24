const { z } = require("zod");

const loginSchema = z.strictObject({
    email: z.email(),
    password: z.string().min(1)
});

module.exports = { loginSchema};