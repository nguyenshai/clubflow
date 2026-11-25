# Auth

Sign-in for the three roles with the demo accounts (`docs/data-story.md`). There is no sign-up, no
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
| `400` | `validation_failed` | `email` or `password` missing or empty; `fields` names each one |
| `401` | `invalid_credentials` | Wrong password or unknown e-mail (the same answer for both) |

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

{"error": {"code": "invalid_credentials", "message": "E-mail or password is wrong."}}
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

{"error": {"code": "validation_failed", "message": "Some fields are invalid.", "fields": {"email": "E-mail is required.", "password": "Password is required."}}}
```

## GET /api/auth/me

**Who:** any signed-in role. The front end calls it after a reload to learn who the token belongs to.

**Success `200`:** `user` with `id`, `name` and `role`.

**Errors:** `401` `unauthorized` without a token or with a refused one.

```http
GET /api/auth/me
Authorization: Bearer {{token:exec}}
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"user": {"id": "u-exec", "name": "Minh Anh", "role": "executive"}}
```

Without a token:

```http
GET /api/auth/me
```

```http
HTTP/1.1 401 Unauthorized
Content-Type: application/json

{"error": {"code": "unauthorized", "message": "Sign in first."}}
```

## Changes

- 2026-11-25: first version (Hải).
