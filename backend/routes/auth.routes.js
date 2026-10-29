import express from 'express'
import {login,getMe,logout} from '../controller/auth.controller.js'
import { requireAuth } from '../midleware/requireAuth.js';
import { loginSchema } from '../validation/auth.validation.js';
import { validateBody } from '../midleware/validate.middleware.js';




export const  authRoutes = express.Router()



authRoutes.post("/login",validateBody(loginSchema), login)
authRoutes.get("/me", requireAuth, getMe)
authRoutes.post("/logout", requireAuth, logout)



