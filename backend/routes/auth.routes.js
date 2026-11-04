import express from 'express'
import {createLoginController,getMe,logout} from '../controller/auth.controller.js'
import { loginUser } from '../config/auth.dependencies.js';
import { requireAuth } from '../midleware/requireAuth.js';
import { loginSchema } from '../validation/auth.validation.js';
import { validateBody } from '../midleware/validate.middleware.js';

import {
    createMeController,
    createLogoutController
} from "../controller/auth.controller.js";

import {
    bearerAuth,
    getCurrentUser,
    logoutCurrentToken
} from "../config/auth.protected.dependencies.js";




export const  authRoutes = express.Router()



authRoutes.post("/login",validateBody(loginSchema), createLoginController({loginUser}))
authRoutes.get("/me", bearerAuth, createMeController({getCurrentUser}))
authRoutes.post("/logout", bearerAuth, createLogoutController({logoutCurrentToken}))



