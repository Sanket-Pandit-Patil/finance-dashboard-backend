import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../middleware/authenticate";
import { requireRoles } from "../middleware/requireRoles";
import { validate } from "../middleware/validate";
import { createUser, listUsers, updateUser } from "../services/user.service";
import { asyncHandler } from "../utils/asyncHandler";
import {
  createUserBodySchema,
  updateUserBodySchema,
  uuidParamSchema,
} from "../validators/schemas";

export const usersRouter = Router();

usersRouter.use(authenticate, requireRoles(Role.ADMIN));

usersRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const users = await listUsers();
    res.json({ data: users });
  })
);

usersRouter.post(
  "/",
  validate({ body: createUserBodySchema }),
  asyncHandler(async (req, res) => {
    const user = await createUser(req.body);
    res.status(201).json(user);
  })
);

usersRouter.patch(
  "/:id",
  validate({ params: uuidParamSchema, body: updateUserBodySchema }),
  asyncHandler(async (req, res) => {
    const user = await updateUser(req.params.id as string, req.body);
    res.json(user);
  })
);
