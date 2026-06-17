import jwt
from jwt import PyJWKClient
from decouple import config
from django.contrib.auth.models import User
from rest_framework.authentication import BaseAuthentication

_jwks_client = None

def get_jwks_client():
    global _jwks_client
    if _jwks_client is None:
        _jwks_client = PyJWKClient(
            f"{config('CLERK_ISSUER_URL')}/.well-known/jwks.json"
        )
    return _jwks_client

def verify_clerk_token(token):
    client = get_jwks_client()
    signing_key = client.get_signing_key_from_jwt(token)
    payload = jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],
        issuer=config('CLERK_ISSUER_URL'),
    )
    return payload

class ClerkJWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return None
        token = auth_header.split(" ")[1]
        try:
            payload = verify_clerk_token(token)
        except Exception:
            return None
        email = payload.get("email")
        if not email:
            return None
        first_name = payload.get("first_name", "")
        last_name = payload.get("last_name", "")
        user, created = User.objects.get_or_create(
            email=email,
            defaults={
                "username": email.split("@")[0],
                "first_name": first_name,
                "last_name": last_name,
            },
        )
        if created:
            user.set_unusable_password()
            user.save()
            from users.models import UserProfile
            UserProfile.objects.get_or_create(user=user)
        elif first_name and (user.first_name != first_name or user.last_name != last_name):
            user.first_name = first_name
            user.last_name = last_name
            user.save(update_fields=["first_name", "last_name"])
        return (user, token)
