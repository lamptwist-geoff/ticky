from django.contrib.auth.models import User
from django.db.models import Max
from rest_framework import serializers

from .models import Requestor, Ticket, TicketAttachment


class UserMiniSerializer(serializers.ModelSerializer):
    """Compact representation of a team member (for assignees)."""
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'name']

    def get_name(self, obj):
        return obj.get_full_name() or obj.username


def next_position(status):
    """End-of-column position for a new ticket, so board order is stable."""
    top = Ticket.objects.filter(status=status).aggregate(m=Max('position'))['m']
    return (top or 0) + 1


class RequestorSerializer(serializers.ModelSerializer):
    ticket_count = serializers.IntegerField(source='tickets.count', read_only=True)

    class Meta:
        model = Requestor
        fields = ['id', 'name', 'email', 'company', 'notes', 'created_at', 'ticket_count']
        read_only_fields = ['id', 'created_at', 'ticket_count']


def resolve_requestor(name, email, company='', *, match_existing=True):
    """
    Find-or-create a Requestor from a free-text name/email.

    When match_existing is True (the trusted, authenticated path) an existing
    Requestor is reused by email. We only ever *backfill* empty fields — we never
    overwrite an existing name/company, so a caller can't rename someone else.

    When match_existing is False (the public, unauthenticated path) we always
    create a fresh Requestor. This stops an anonymous submitter from attaching to,
    or mutating, an internal contact by guessing their email.

    Returns None when nothing usable was provided.
    """
    name = (name or '').strip()
    email = (email or '').strip()
    company = (company or '').strip()
    if not name and not email:
        return None

    requestor = None
    if match_existing and email:
        requestor = Requestor.objects.filter(email__iexact=email).first()
    if requestor is None:
        return Requestor.objects.create(name=name or email, email=email, company=company)

    # Only fill fields that are currently empty — never clobber existing values.
    updates = []
    if name and not requestor.name:
        requestor.name = name
        updates.append('name')
    if company and not requestor.company:
        requestor.company = company
        updates.append('company')
    if updates:
        requestor.save(update_fields=updates)
    return requestor


class AttachmentSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = TicketAttachment
        fields = ['id', 'url', 'original_name', 'uploaded_at']

    def get_url(self, obj):
        request = self.context.get('request')
        url = obj.file.url
        return request.build_absolute_uri(url) if request else url


class TicketSerializer(serializers.ModelSerializer):
    requestor = RequestorSerializer(read_only=True)
    requestor_id = serializers.PrimaryKeyRelatedField(
        queryset=Requestor.objects.all(),
        source='requestor',
        write_only=True,
        required=False,
        allow_null=True,
    )
    # Convenience: create/attach a requestor inline by typing a name (+ email).
    requestor_name = serializers.CharField(write_only=True, required=False, allow_blank=True)
    requestor_email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    assignee = UserMiniSerializer(read_only=True)
    assignee_id = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.all(),
        source='assignee',
        write_only=True,
        required=False,
        allow_null=True,
    )
    type_display = serializers.CharField(source='get_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    priority_display = serializers.CharField(source='get_priority_display', read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'title', 'description',
            'type', 'type_display',
            'status', 'status_display',
            'priority', 'priority_display',
            'requestor', 'requestor_id', 'requestor_name', 'requestor_email',
            'assignee', 'assignee_id',
            'due_date', 'position', 'source',
            'created_at', 'updated_at',
            'attachments',
        ]
        read_only_fields = ['id', 'source', 'created_at', 'updated_at']

    def _apply_inline_requestor(self, validated_data):
        name = validated_data.pop('requestor_name', None)
        email = validated_data.pop('requestor_email', None)
        # An explicit requestor_id always wins over the inline name/email.
        if 'requestor' in validated_data and validated_data['requestor'] is not None:
            return
        resolved = resolve_requestor(name, email)
        if resolved is not None:
            validated_data['requestor'] = resolved

    def create(self, validated_data):
        self._apply_inline_requestor(validated_data)
        # Give every new card a stable end-of-column position so the board order
        # is well-defined before anything is dragged.
        if 'position' not in validated_data:
            validated_data['position'] = next_position(
                validated_data.get('status', Ticket.Status.NEW)
            )
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._apply_inline_requestor(validated_data)
        return super().update(instance, validated_data)


class PublicTicketSerializer(serializers.ModelSerializer):
    """Used by the unauthenticated public submission endpoint."""
    requestor_name = serializers.CharField(write_only=True)
    requestor_email = serializers.EmailField(write_only=True, required=False, allow_blank=True)
    requestor_company = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = Ticket
        fields = [
            'id', 'title', 'description', 'type',
            'requestor_name', 'requestor_email', 'requestor_company',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def create(self, validated_data):
        name = validated_data.pop('requestor_name', '')
        email = validated_data.pop('requestor_email', '')
        company = validated_data.pop('requestor_company', '')
        # match_existing=False: never reuse/mutate an internal requestor from an
        # anonymous submission (an attacker could guess an internal email).
        validated_data['requestor'] = resolve_requestor(name, email, company, match_existing=False)
        # Public submissions always land in the triage column.
        validated_data['status'] = Ticket.Status.NEW
        validated_data['source'] = Ticket.SOURCE_PUBLIC
        validated_data['position'] = next_position(Ticket.Status.NEW)
        return super().create(validated_data)
