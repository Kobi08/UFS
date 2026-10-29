## Validation Error Response

**HTTP Status:** `400 Bad Request`

**Error Code:** `VALIDATION_ERROR`

Returned when the request body fails validation.

**Response format:**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      {
        "field": "email",
        "message": "Invalid email address"
      }
    ]
  }
}
```

**Response fields:**

| Field | Type | Required | Description |
|---|---|---|---|
| `error.code` | string | Yes | Error identifier: `VALIDATION_ERROR` |
| `error.message` | string | Yes | General validation failure message |
| `error.details` | array of objects | No | Individual validation errors |
| `error.details[].field` | string | Yes, when a detail is present | Name or path of the invalid field |
| `error.details[].message` | string | Yes, when a detail is present | Explanation of the validation failure |

Each item in `details` identifies the invalid field and explains the validation problem. The `details` field may be omitted when individual validation errors are not available.