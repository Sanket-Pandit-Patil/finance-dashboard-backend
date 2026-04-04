export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Finance Dashboard API",
    version: "1.0.0",
    description:
      "REST API for financial records, role-based access (VIEWER, ANALYST, ADMIN), JWT auth, and dashboard aggregates. See README for role matrix and setup.",
  },
  servers: [{ url: "/api/v1", description: "API v1" }],
  tags: [
    { name: "Auth" },
    { name: "Users", description: "Admin only" },
    { name: "Records" },
    { name: "Dashboard" },
    { name: "Health" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Error: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: {},
            },
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string" },
        },
      },
      LoginResponse: {
        type: "object",
        properties: {
          accessToken: { type: "string" },
          tokenType: { type: "string", example: "Bearer" },
          expiresIn: { type: "string" },
          user: { $ref: "#/components/schemas/UserPublic" },
        },
      },
      RegisterRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", minLength: 8 },
        },
        description: "Creates an ACTIVE user with role VIEWER. Same response shape as login (JWT included).",
      },
      UserPublic: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          email: { type: "string" },
          role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"] },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE"] },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      CreateUserRequest: {
        type: "object",
        required: ["email", "password", "role"],
        properties: {
          email: { type: "string" },
          password: { type: "string", minLength: 8 },
          role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"] },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE"] },
        },
      },
      UpdateUserRequest: {
        type: "object",
        properties: {
          role: { type: "string", enum: ["VIEWER", "ANALYST", "ADMIN"] },
          status: { type: "string", enum: ["ACTIVE", "INACTIVE"] },
        },
      },
      FinancialRecord: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          amount: { type: "number" },
          type: { type: "string", enum: ["INCOME", "EXPENSE"] },
          category: { type: "string" },
          date: { type: "string", format: "date" },
          notes: { type: "string", nullable: true },
          userId: { type: "string" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
    },
  },
  paths: {
    "/": {
      get: {
        tags: ["Health"],
        summary: "API root — service info and entrypoint links",
        responses: {
          "200": {
            description: "JSON with version and main paths",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    version: { type: "string" },
                    message: { type: "string" },
                    endpoints: { type: "object" },
                  },
                },
              },
            },
          },
        },
      },
    },
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Liveness check",
        responses: {
          "200": {
            description: "OK",
            content: {
              "application/json": {
                schema: { type: "object", properties: { status: { type: "string" } } },
              },
            },
          },
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Sign up (public); creates VIEWER + returns JWT",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/RegisterRequest" } } },
        },
        responses: {
          "201": {
            description: "User created; JWT issued",
            content: { "application/json": { schema: { $ref: "#/components/schemas/LoginResponse" } } },
          },
          "409": { description: "Email already registered", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login and obtain JWT",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } } },
        },
        responses: {
          "200": {
            description: "JWT issued",
            content: { "application/json": { schema: { $ref: "#/components/schemas/LoginResponse" } } },
          },
          "401": { description: "Invalid credentials", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        },
      },
    },
    "/users": {
      get: {
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        summary: "List users (ADMIN)",
        responses: {
          "200": { description: "User list" },
          "403": { description: "Forbidden" },
        },
      },
      post: {
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        summary: "Create user (ADMIN)",
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CreateUserRequest" } } },
        },
        responses: {
          "201": { description: "Created", content: { "application/json": { schema: { $ref: "#/components/schemas/UserPublic" } } } },
          "409": { description: "Email exists" },
        },
      },
    },
    "/users/{id}": {
      patch: {
        tags: ["Users"],
        security: [{ bearerAuth: [] }],
        summary: "Update user role/status (ADMIN)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          content: { "application/json": { schema: { $ref: "#/components/schemas/UpdateUserRequest" } } },
        },
        responses: {
          "200": { description: "Updated" },
          "404": { description: "Not found" },
        },
      },
    },
    "/records": {
      get: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "List records with filters and pagination",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "type", in: "query", schema: { type: "string", enum: ["INCOME", "EXPENSE"] } },
          {
            name: "sortBy",
            in: "query",
            schema: { type: "string", enum: ["date", "createdAt"], default: "date" },
            description: "Primary sort field (tie-break: date ↔ createdAt, then id)",
          },
          {
            name: "sortOrder",
            in: "query",
            schema: { type: "string", enum: ["asc", "desc"], default: "desc" },
          },
        ],
        responses: { "200": { description: "Paginated records" } },
      },
      post: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Create record (ADMIN or ANALYST)",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["amount", "type", "category", "date"],
                properties: {
                  amount: { type: "number", exclusiveMinimum: 0 },
                  type: { type: "string", enum: ["INCOME", "EXPENSE"] },
                  category: { type: "string" },
                  date: { type: "string", format: "date-time" },
                  notes: { type: "string" },
                },
              },
            },
          },
        },
        responses: { "201": { description: "Created" }, "403": { description: "VIEWER cannot create" } },
      },
    },
    "/records/{id}": {
      get: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Get record by id",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "200": { description: "Record" }, "404": { description: "Not found" } },
      },
      patch: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Update record (ADMIN: any; ANALYST: own records only)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                description:
                  "Send at least one field. Omitted fields stay unchanged. Use null for notes to clear.",
                properties: {
                  amount: { type: "number", exclusiveMinimum: 0 },
                  type: { type: "string", enum: ["INCOME", "EXPENSE"] },
                  category: { type: "string" },
                  date: { type: "string", format: "date-time" },
                  notes: { type: "string", nullable: true },
                },
              },
              examples: {
                notesOnly: {
                  summary: "Update notes only",
                  value: { notes: "Updated via Swagger" },
                },
                multiple: {
                  summary: "Change amount and category",
                  value: { amount: 150.5, category: "Utilities" },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Updated" },
          "403": { description: "VIEWER cannot update, or ANALYST updating another user's record" },
        },
      },
      delete: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Soft-delete record (ADMIN)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: { "204": { description: "Deleted" }, "403": { description: "Not ADMIN" } },
      },
    },
    "/records/{id}/restore": {
      post: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Restore soft-deleted record (ADMIN)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: {
          "200": { description: "Restored record" },
          "403": { description: "Not ADMIN" },
          "404": { description: "Not found" },
          "409": { description: "Record is not deleted" },
        },
      },
    },
    "/records/{id}/permanent": {
      delete: {
        tags: ["Records"],
        security: [{ bearerAuth: [] }],
        summary: "Permanently delete record from DB (ADMIN); irreversible",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: {
          "204": { description: "Removed" },
          "403": { description: "Not ADMIN" },
          "404": { description: "Not found" },
        },
      },
    },
    "/dashboard/summary": {
      get: {
        tags: ["Dashboard"],
        security: [{ bearerAuth: [] }],
        summary: "Totals, net balance, category breakdown",
        parameters: [
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: { "200": { description: "Summary payload" } },
      },
    },
    "/dashboard/trends": {
      get: {
        tags: ["Dashboard"],
        security: [{ bearerAuth: [] }],
        summary: "Income/expense trends by week or month",
        parameters: [
          { name: "granularity", in: "query", schema: { type: "string", enum: ["weekly", "monthly"], default: "monthly" } },
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: { "200": { description: "Trend series" } },
      },
    },
    "/dashboard/recent": {
      get: {
        tags: ["Dashboard"],
        security: [{ bearerAuth: [] }],
        summary: "Recent activity by createdAt",
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", default: 10 } },
          { name: "from", in: "query", schema: { type: "string", format: "date" } },
          { name: "to", in: "query", schema: { type: "string", format: "date" } },
        ],
        responses: { "200": { description: "Recent records" } },
      },
    },
  },
};
