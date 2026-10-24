import express from 'express'
import {login,getMe,logout} from '../controller/auth.controller.js'
import { requireAuth } from '../midleware/requireAuth.js';



export const  authRoutes = express.Router()



authRoutes.post("/login", login)
authRoutes.get("/me", requireAuth, getMe)
authRoutes.post("/logout", requireAuth, logout)



