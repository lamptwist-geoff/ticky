from django.urls import path
from . import views

urlpatterns = [
    path('users/me/', views.CurrentUserView.as_view(), name='current-user'),
    path('users/<int:user_id>/', views.UserDetailView.as_view(), name='user_detail'),
]
