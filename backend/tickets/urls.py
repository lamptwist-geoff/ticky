from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import MemberListView, PublicTicketCreateView, RequestorViewSet, TicketViewSet

router = DefaultRouter()
router.register('tickets', TicketViewSet)
router.register('requestors', RequestorViewSet)

urlpatterns = [
    path('public/tickets/', PublicTicketCreateView.as_view(), name='public-ticket-create'),
    path('members/', MemberListView.as_view(), name='member-list'),
]
urlpatterns += router.urls
