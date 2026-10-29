POST
/api/v1/auth/login

Request body
{
  "email": "student@example.com",
  "password": "example-password"
}


Successful response — HTTP 200
{
  "data": {
    "accessToken": "<signed-jwt-access-token>",
    "tokenType": "Bearer",
    "expiresIn": 900,
    "user": {
      "id": "user_001",
      "name": "Demo Student",
      "email": "student@example.com"
    }
  }
}


B. Get the authenticated user
GET
/api/v1/auth/me

The frontend must send the token received during login.
Authorization: Bearer <accessToken>


Successful response — HTTP 200
{
  "data": {
    "id": "user_001",
    "name": "Demo Student",
    "email": "student@example.com",
    "activeOrganization": {
      "id": "org_001",
      "name": "Demo University",
      "role": "STANDARD_USER"
    }
  }
}


C. Logout
POST
/api/v1/auth/logout

JWTs have one important limitation: deleting a token from React does not automatically invalidate a copy that someone else possesses.

For proper server-side logout, we'll give each token a unique jti identifier and store revoked token identifiers until their expiration. The authentication middleware will check revocation as well as token validity. 

OWASP Cheat Sheet Series
+1




Planned response — HTTP 200
{
  "data": {
    "message": "Logged out successfully."
  }
}

D. Missing or invalid token
For a request without a token, we preserve your existing response:
{
  "error": {
    "code": "AUTHENTICATION_REQUIRED",
    "message": "Authentication is required to access assets."
  }
}



