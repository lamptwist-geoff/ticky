from django.contrib import admin

from .models import Requestor, Ticket, TicketAttachment


@admin.register(Requestor)
class RequestorAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'company', 'created_at']
    search_fields = ['name', 'email', 'company']


class TicketAttachmentInline(admin.TabularInline):
    model = TicketAttachment
    extra = 0
    readonly_fields = ['uploaded_at']


@admin.register(Ticket)
class TicketAdmin(admin.ModelAdmin):
    list_display = ['id', 'title', 'type', 'status', 'priority', 'requestor', 'assignee', 'due_date', 'source', 'created_at']
    list_filter = ['status', 'type', 'priority', 'source']
    search_fields = ['title', 'description', 'requestor__name', 'requestor__email']
    autocomplete_fields = ['requestor', 'assignee']
    list_select_related = ['requestor', 'assignee']
    inlines = [TicketAttachmentInline]
    date_hierarchy = 'created_at'
