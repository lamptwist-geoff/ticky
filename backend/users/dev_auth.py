"""
DEV-ONLY authentication bypass.

When DEV_AUTH_BYPASS=True (see core/settings.py) every request is treated as a
single local 'dev' superuser, so the app runs end-to-end without a Clerk
instance. This is for local development only and must NEVER be enabled in
production — guard rails in settings.py keep it opt-in via an explicit env var.
"""
from django.contrib.auth.models import User
from rest_framework.authentication import BaseAuthentication


class DevBypassAuthentication(BaseAuthentication):
    def authenticate(self, request):
        user, created = User.objects.get_or_create(
            username='dev',
            defaults={
                'email': 'dev@localhost',
                'first_name': 'Dev',
                'last_name': 'User',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        if created:
            user.set_unusable_password()
            user.save()
            # Mirror the template's behaviour of giving every user a profile.
            from users.models import UserProfile
            UserProfile.objects.get_or_create(user=user)
        return (user, None)
