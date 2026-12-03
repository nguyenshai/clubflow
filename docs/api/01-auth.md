# Auth

Sign-in for the three roles with the demo accounts (`docs/design/data-story.md`). There is no sign-up, no
password recovery and no sign-out endpoint: signing out only clears the token in the front end.

## POST /api/auth/login

**Who:** public.

**Body**

| Field | Type | Required | Limits |
|---|---|---|---|
| `email` | string | yes | 1–254 characters |
| `password` | string | yes | 1–200 characters |

**Success `200`:** `token` (string) and `user` with `id`, `name` and `role` (`executive`, `applicant`
or `interviewer`).

**Errors**

| Status | `code` | When |
|---|---|---|
| `400` | `VALIDATION` | `email` or `password` missing or empty; `fields` names each one |
| `401` | `INVALID_CREDENTIALS` | Wrong password or unknown e-mail (the same answer for both) |

```http
POST /api/auth/login
Content-Type: application/json

{"email": "studenta@clubflow.test", "password": "studenta-demo"}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"token": "…", "user": {"id": "u-studenta", "name": "Student A", "role": "applicant"}}
```
A wrong password:

```http
POST /api/auth/login
Content-Type: application/json

{"email": "studenta@clubflow.test", "password": "not-the-password"}
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "INVALID_CREDENTIALS", "message": "E-mail or password is wrong.", "fields": {}, "details": {}}}
```
Missing fields:

```http
POST /api/auth/login
Content-Type: application/json

{"email": "", "password": ""}
```

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json

{"error": {"code": "VALIDATION", "message": "Some fields are invalid.", "fields": {"email": "E-mail is required.", "password": "Password is required."}, "details": {}}}
```
## GET /api/auth/me

**Who:** any signed-in role. The front end calls it after a reload to learn who the token belongs to.

**Success `200`:** `user` with `id`, `name` and `role`.

**Errors:** `401` `UNAUTHENTICATED` without a token or with a refused one.

```http
GET /api/auth/me
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"user": {"id": "u-exec", "name": "Phạm Ngọc Anh", "role": "executive"}}
```
Without a token:

```http
GET /api/auth/me
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "UNAUTHENTICATED", "message": "Sign in first.", "fields": {}, "details": {}}}
```
## Changes

- 2026-11-25: first version (Hải).
- 2026-11-25: error shape and codes aligned with `04-applications.md` (always `fields` and `details`, upper-case codes).
- 2026-12-03: the data story moved to `docs/design/data-story.md` (docs folder regrouped, agreed by the team). Path only; no endpoint or example changed.
