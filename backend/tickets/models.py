from django.contrib.auth.models import User
from django.db import models


class Requestor(models.Model):
    """
    The person a ticket is for / who asked for the work.

    Kept deliberately lightweight: a name is enough, email/company are optional.
    Later, when people submit tickets themselves, the public form fills these in.
    """
    name = models.CharField(max_length=200)
    email = models.EmailField(blank=True)
    company = models.CharField(max_length=200, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'requestor'
        ordering = ['name']

    def __str__(self):
        return self.name


class Ticket(models.Model):
    """A single request: analysis, coding, bugfix, etc."""

    class Type(models.TextChoices):
        ANALYSIS = 'analysis', 'Analysis'
        CODING = 'coding', 'Coding'
        BUGFIX = 'bugfix', 'Bug fix'
        FEATURE = 'feature', 'Feature'
        QUESTION = 'question', 'Question'
        OTHER = 'other', 'Other'

    class Status(models.TextChoices):
        NEW = 'new', 'New'
        TODO = 'todo', 'To do'
        IN_PROGRESS = 'in_progress', 'In progress'
        BLOCKED = 'blocked', 'Blocked'
        DONE = 'done', 'Done'

    class Priority(models.TextChoices):
        LOW = 'low', 'Low'
        MEDIUM = 'medium', 'Medium'
        HIGH = 'high', 'High'
        URGENT = 'urgent', 'Urgent'

    SOURCE_INTERNAL = 'internal'
    SOURCE_PUBLIC = 'public'

    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    type = models.CharField(max_length=20, choices=Type.choices, default=Type.OTHER)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    priority = models.CharField(max_length=20, choices=Priority.choices, default=Priority.MEDIUM)
    requestor = models.ForeignKey(
        Requestor,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='tickets',
    )
    # Who is doing the work (a team member / logged-in user).
    assignee = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='assigned_tickets',
    )
    due_date = models.DateField(null=True, blank=True)
    # Fractional position lets the board reorder cards within a column by
    # dropping a new value between two neighbours, without renumbering siblings.
    position = models.FloatField(default=0)
    source = models.CharField(max_length=20, default=SOURCE_INTERNAL)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'ticket'
        ordering = ['position', '-created_at']
        indexes = [
            models.Index(fields=['status', 'position']),
            models.Index(fields=['due_date']),
        ]

    def __str__(self):
        return f'#{self.pk} {self.title}'


class TicketAttachment(models.Model):
    """An image/screenshot attached to a ticket (e.g. from the public form)."""
    ticket = models.ForeignKey(Ticket, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='attachments/%Y/%m/')
    original_name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'ticket_attachment'
        ordering = ['uploaded_at']

    def __str__(self):
        return self.original_name or self.file.name
