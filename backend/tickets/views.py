from datetime import timedelta

from django.contrib.auth.models import User
from django.db.models import Count, Q
from django.utils import timezone
from rest_framework import generics, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import Requestor, Ticket, TicketAttachment
from .serializers import (
    PublicTicketSerializer,
    RequestorSerializer,
    TicketSerializer,
    UserMiniSerializer,
)

MAX_ATTACHMENTS = 6
MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_TYPES = {'image/png', 'image/jpeg', 'image/gif', 'image/webp'}


def save_attachments(ticket, files):
    """Persist up to MAX_ATTACHMENTS valid image uploads for a ticket."""
    for f in (files or [])[:MAX_ATTACHMENTS]:
        if f.size > MAX_ATTACHMENT_SIZE:
            continue
        if (getattr(f, 'content_type', '') or '') not in ALLOWED_IMAGE_TYPES:
            continue
        TicketAttachment.objects.create(ticket=ticket, file=f, original_name=(f.name or '')[:255])


class TicketViewSet(viewsets.ModelViewSet):
    """Full CRUD for tickets, plus filtering and a stats summary."""
    queryset = Ticket.objects.select_related('requestor', 'assignee').all()
    serializer_class = TicketSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        p = self.request.query_params
        if p.get('status'):
            qs = qs.filter(status=p['status'])
        if p.get('type'):
            qs = qs.filter(type=p['type'])
        if p.get('priority'):
            qs = qs.filter(priority=p['priority'])
        requestor = p.get('requestor')
        if requestor and requestor.isdigit():
            qs = qs.filter(requestor_id=int(requestor))
        if p.get('source'):
            qs = qs.filter(source=p['source'])
        assignee = p.get('assignee')
        if assignee == 'unassigned':
            qs = qs.filter(assignee__isnull=True)
        elif assignee and assignee.isdigit():
            qs = qs.filter(assignee_id=int(assignee))
        search = p.get('search')
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))
        return qs

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Counts used by the dashboard header and planning view."""
        qs = Ticket.objects.all()
        today = timezone.localdate()
        week_end = today + timedelta(days=7)
        open_qs = qs.exclude(status=Ticket.Status.DONE)

        by_status = {
            row['status']: row['c']
            for row in qs.values('status').annotate(c=Count('id'))
        }
        by_type = {
            row['type']: row['c']
            for row in qs.values('type').annotate(c=Count('id'))
        }
        return Response({
            'total': qs.count(),
            'open': open_qs.count(),
            'by_status': by_status,
            'by_type': by_type,
            'overdue': open_qs.filter(due_date__lt=today).count(),
            'due_today': open_qs.filter(due_date=today).count(),
            'due_this_week': open_qs.filter(due_date__gte=today, due_date__lte=week_end).count(),
            'unscheduled': open_qs.filter(due_date__isnull=True).count(),
        })

    @action(detail=True, methods=['post'])
    def assign_me(self, request, pk=None):
        """Assign this ticket to the current user (\"take it\")."""
        ticket = self.get_object()
        ticket.assignee = request.user
        ticket.save(update_fields=['assignee', 'updated_at'])
        return Response(self.get_serializer(ticket).data)

    @action(detail=True, methods=['post'], parser_classes=[MultiPartParser, FormParser])
    def attachments(self, request, pk=None):
        """Attach one or more images (form field 'images') to this ticket."""
        ticket = self.get_object()
        save_attachments(ticket, request.FILES.getlist('images'))
        return Response(self.get_serializer(ticket).data)

    @action(detail=True, methods=['delete'], url_path=r'attachments/(?P<att_id>[0-9]+)')
    def delete_attachment(self, request, pk=None, att_id=None):
        ticket = self.get_object()
        ticket.attachments.filter(id=att_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class RequestorViewSet(viewsets.ModelViewSet):
    queryset = Requestor.objects.all()
    serializer_class = RequestorSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        search = self.request.query_params.get('search')
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(email__icontains=search))
        return qs


class PublicTicketCreateView(generics.CreateAPIView):
    """
    Unauthenticated endpoint so anyone can file a ticket with their question.
    Lands in the 'New' column for triage. Rate-limited to deter abuse.
    """
    queryset = Ticket.objects.all()
    serializer_class = PublicTicketSerializer
    permission_classes = [permissions.AllowAny]
    authentication_classes = []
    throttle_classes = [AnonRateThrottle]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def perform_create(self, serializer):
        ticket = serializer.save()
        save_attachments(ticket, self.request.FILES.getlist('images'))


class MemberListView(generics.ListAPIView):
    """Team members that can be assigned to tickets."""
    serializer_class = UserMiniSerializer
    queryset = User.objects.filter(is_active=True).order_by('username')
