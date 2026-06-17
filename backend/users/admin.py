from django.contrib import admin
from .models import UserProfile

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """
    Django admin configuration for UserProfile model
    """
    list_display = ['user', 'avatar', 'score']  # Fields to display in admin list view
    list_filter = ['score']  # Fields to filter by in admin
    search_fields = ['user__username', 'user__email']  # Fields to search by in admin
