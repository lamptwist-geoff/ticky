from django.db import models
from django.contrib.auth.models import User

class UserProfile(models.Model):
    """
    Extended user profile model with additional user information
    """
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    avatar = models.URLField(blank=True, null=True)  # User avatar URL
    score = models.IntegerField(blank=True, null=True)  # User score

    class Meta:
        db_table = 'user_profile'

    def __str__(self):
        return f"Profile of {self.user.username}"
