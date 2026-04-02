import { Router } from "express";
import { login, register } from "../services/auth.service";
import { asyncHandler } from "../utils/asyncHandler";
import { validate } from "../middleware/validate";
import { loginBodySchema, registerBodySchema } from "../validators/schemas";

export const authRouter = Router();

authRouter.post(
  "/register",
  validate({ body: registerBodySchema }),
  asyncHandler(async (req, res) => {
    const result = await register(req.body);
    res.status(201).json(result);
  })
);

authRouter.post(
  "/login",
  validate({ body: loginBodySchema }),
  asyncHandler(async (req, res) => {
    const result = await login(req.body);
    res.json(result);
  })
);
