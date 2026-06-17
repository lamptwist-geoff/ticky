from datetime import timedelta

from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from django.utils import timezone

from tickets.models import Requestor, Ticket


class Command(BaseCommand):
    help = "Seed the database with a few sample requestors and tickets for demoing the board."

    def add_arguments(self, parser):
        parser.add_argument(
            '--fresh',
            action='store_true',
            help='Delete existing tickets and requestors before seeding.',
        )

    def handle(self, *args, **options):
        if options['fresh']:
            Ticket.objects.all().delete()
            Requestor.objects.all().delete()
            self.stdout.write(self.style.WARNING('Cleared existing tickets and requestors.'))

        if Ticket.objects.exists():
            self.stdout.write(self.style.WARNING(
                'Tickets already exist — skipping seed. Use --fresh to reset.'
            ))
            return

        today = timezone.localdate()

        # The local dev superuser, so a few tickets show an assignee out of the box.
        dev, _ = User.objects.get_or_create(
            username='dev',
            defaults={
                'first_name': 'Dev',
                'last_name': 'User',
                'email': 'dev@localhost',
                'is_staff': True,
                'is_superuser': True,
            },
        )

        people = {
            name: Requestor.objects.create(name=name, email=email, company=company)
            for name, email, company in [
                ('Sofie Janssens', 'sofie@lamptwist.be', 'Lamptwist'),
                ('Marketing Team', 'marketing@lamptwist.be', 'Lamptwist'),
                ('Warehouse', 'warehouse@lamptwist.be', 'Lamptwist'),
                ('Tom (Finance)', 'finance@lamptwist.be', 'Lamptwist'),
            ]
        }

        T = Ticket.Type
        S = Ticket.Status
        P = Ticket.Priority

        rows = [
            # title, type, status, priority, requestor, due offset (days from today)
            ('Analyse drop in conversion last week', T.ANALYSIS, S.NEW, P.HIGH, 'Marketing Team', 2),
            ('New customer wants bulk-order portal', T.FEATURE, S.NEW, P.MEDIUM, 'Sofie Janssens', None),
            ('Stock sync fails for 3 SKUs', T.BUGFIX, S.TODO, P.URGENT, 'Warehouse', 1),
            ('Export monthly sales to CSV', T.CODING, S.TODO, P.MEDIUM, 'Tom (Finance)', 5),
            ('Competitor price scrape — add Westwing', T.CODING, S.IN_PROGRESS, P.HIGH, 'Sofie Janssens', 3),
            ('Why are returns up 12%?', T.ANALYSIS, S.IN_PROGRESS, P.MEDIUM, 'Marketing Team', 4),
            ('Invoice PDF missing VAT line', T.BUGFIX, S.BLOCKED, P.HIGH, 'Tom (Finance)', -1),
            ('Set up weekly KPI email', T.FEATURE, S.TODO, P.LOW, 'Marketing Team', 9),
            ('Clarify shipping rule for NL', T.QUESTION, S.NEW, P.LOW, 'Warehouse', None),
            ('Migrate old product images', T.OTHER, S.DONE, P.LOW, 'Sofie Janssens', -3),
            ('Dashboard: add revenue chart', T.CODING, S.DONE, P.MEDIUM, 'Marketing Team', -2),
            ('Fix typo on checkout page', T.BUGFIX, S.DONE, P.LOW, 'Sofie Janssens', -4),
        ]

        for i, (title, type_, status, priority, who, due_offset) in enumerate(rows):
            Ticket.objects.create(
                title=title,
                description='',
                type=type_,
                status=status,
                priority=priority,
                requestor=people[who],
                assignee=dev if status == S.IN_PROGRESS else None,
                due_date=(today + timedelta(days=due_offset)) if due_offset is not None else None,
                position=i,
            )

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {len(rows)} tickets and {len(people)} requestors.'
        ))
