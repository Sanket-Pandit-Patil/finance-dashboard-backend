import { Router } from "express";
import { Role } from "@prisma/client";
import { authenticate } from "../middleware/authenticate";
import { requireRoles } from "../middleware/requireRoles";
import { validate } from "../middleware/validate";
import {
  createRecord,
  getRecordById,
  listRecords,
  permanentlyDeleteRecord,
  restoreRecord,
  softDeleteRecord,
  updateRecord,
} from "../services/record.service";
import { asyncHandler } from "../utils/asyncHandler";
import {
  createRecordBodySchema,
  listRecordsQuerySchema,
  updateRecordBodySchema,
  uuidParamSchema,
  type ListRecordsQuery,
} from "../validators/schemas";

export const recordsRouter = Router();

recordsRouter.use(authenticate);

recordsRouter.get(
  "/",
  validate({ query: listRecordsQuerySchema }),
  asyncHandler(async (req, res) => {
    const result = await listRecords(req.query as unknown as ListRecordsQuery);
    res.json(result);
  })
);

recordsRouter.get(
  "/:id",
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    const record = await getRecordById(req.params.id as string);
    res.json(record);
  })
);

recordsRouter.post(
  "/",
  requireRoles(Role.ADMIN, Role.ANALYST),
  validate({ body: createRecordBodySchema }),
  asyncHandler(async (req, res) => {
    const record = await createRecord(req.user!.id, req.body);
    res.status(201).json(record);
  })
);

recordsRouter.post(
  "/:id/restore",
  requireRoles(Role.ADMIN),
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    const record = await restoreRecord(req.params.id as string);
    res.json(record);
  })
);

recordsRouter.delete(
  "/:id/permanent",
  requireRoles(Role.ADMIN),
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    await permanentlyDeleteRecord(req.params.id as string);
    res.status(204).send();
  })
);

recordsRouter.patch(
  "/:id",
  requireRoles(Role.ADMIN, Role.ANALYST),
  validate({ params: uuidParamSchema, body: updateRecordBodySchema }),
  asyncHandler(async (req, res) => {
    const record = await updateRecord(req.params.id as string, req.body, {
      id: req.user!.id,
      role: req.user!.role,
    });
    res.json(record);
  })
);

recordsRouter.delete(
  "/:id",
  requireRoles(Role.ADMIN),
  validate({ params: uuidParamSchema }),
  asyncHandler(async (req, res) => {
    await softDeleteRecord(req.params.id as string);
    res.status(204).send();
  })
);
