# cURL happy paths

Set these for your shell (Git Bash / WSL / macOS/Linux). On Windows PowerShell, use `curl.exe` or adapt quoting.

```bash
export BASE="http://localhost:3000/api/v1"
export TOKEN=""   # set after login
```

---

## 1. Health (no auth)

```bash
curl -sS "$BASE/health"
```

---

## 2. Register (optional; creates VIEWER)

```bash
curl -sS -X POST "$BASE/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"curl-demo@example.com","password":"Password123!"}'
```

Save `accessToken` from the JSON response into `TOKEN` if you use this account.

---

## 3. Login (admin — use after seed)

```bash
export TOKEN="$(
  curl -sS -X POST "$BASE/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@example.com","password":"Admin123!"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken"
)"
echo "TOKEN length: ${#TOKEN}"
```

*(Requires Node on PATH to parse JSON; or paste the token manually.)*

Manual variant:

```bash
curl -sS -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin123!"}'
# Copy accessToken, then:
export TOKEN="paste-here"
```

---

## 4. List users (admin)

```bash
curl -sS "$BASE/users" -H "Authorization: Bearer $TOKEN"
```

---

## 5. List records — sort by `createdAt` ascending

```bash
curl -sS "$BASE/records?sortBy=createdAt&sortOrder=asc&limit=5" \
  -H "Authorization: Bearer $TOKEN"
```

Sort by business `date` (default) descending:

```bash
curl -sS "$BASE/records?sortBy=date&sortOrder=desc" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 6. Create record (admin or analyst)

```bash
curl -sS -X POST "$BASE/records" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 42.5,
    "type": "EXPENSE",
    "category": "Demo",
    "date": "2026-04-01T12:00:00.000Z",
    "notes": "curl happy path"
  }'
```

Copy `id` from the response into `RECORD_ID` for the steps below.

```bash
export RECORD_ID="replace-with-uuid"
```

---

## 7. Get one record

```bash
curl -sS "$BASE/records/$RECORD_ID" -H "Authorization: Bearer $TOKEN"
```

---

## 8. Patch record (admin)

```bash
curl -sS -X PATCH "$BASE/records/$RECORD_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"notes":"updated via curl"}'
```

---

## 9. Dashboard summary

```bash
curl -sS "$BASE/dashboard/summary" -H "Authorization: Bearer $TOKEN"
```

---

## 10. Soft delete → restore → permanent delete (admin)

**Soft delete** (sets `deleted_at`):

```bash
curl -sS -o /dev/null -w "%{http_code}\n" -X DELETE "$BASE/records/$RECORD_ID" \
  -H "Authorization: Bearer $TOKEN"
```

**Restore**:

```bash
curl -sS -X POST "$BASE/records/$RECORD_ID/restore" \
  -H "Authorization: Bearer $TOKEN"
```

**Purge** (irreversible — run only if you intend to remove the row):

```bash
curl -sS -o /dev/null -w "%{http_code}\n" -X DELETE "$BASE/records/$RECORD_ID/permanent" \
  -H "Authorization: Bearer $TOKEN"
```

---

## Analyst-only path (own-record update)

Login as analyst (seed: `analyst@example.com` / `Analyst123!`), create a record with that token, then `PATCH` the same `id`. Patching another user’s record should return **403**.

```bash
curl -sS -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"analyst@example.com","password":"Analyst123!"}'
```
