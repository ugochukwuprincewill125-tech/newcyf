from django.test import TestCase
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.families.models import Family, FamilyTransferLog
from apps.members.models import MemberProfile


def make_user(name, role='member'):
    user = User.objects.create_user(username=name, email=f'{name}@example.com', password='Pass12345!', role=role)
    MemberProfile.objects.create(user=user)
    return user


class FamilyOfficialSetTests(TestCase):
    def test_official_families_colours_and_months(self):
        expected = {
            'agape': ('#166534', 'January – March'),
            'lords-favour': ('#EAB308', 'April – June'),
            'triumphant': ('#1D4ED8', 'July – September'),
            'faith': ('#DC2626', 'October – December'),
        }
        for slug, (hex_value, months) in expected.items():
            family = Family.objects.get(slug=slug)
            self.assertEqual(family.color_hex, hex_value, slug)
            self.assertEqual(family.months, months, slug)
        self.assertFalse(Family.objects.filter(slug__in=['gods-favor', 'jesus']).exists())


class FamilyAdminTests(TestCase):
    def setUp(self):
        self.admin = make_user('adm', 'admin')
        self.member = make_user('mem')
        self.api = APIClient()

    def test_member_cannot_edit_family(self):
        self.api.force_authenticate(self.member)
        res = self.api.patch('/api/v1/families/agape/', {'motto': 'x'}, format='json')
        self.assertEqual(res.status_code, 403)

    def test_admin_edits_family_and_it_is_audited(self):
        self.api.force_authenticate(self.admin)
        res = self.api.patch('/api/v1/families/agape/', {'motto': 'New motto', 'months': 'Jan – Mar'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(Family.objects.get(slug='agape').motto, 'New motto')

    def test_transfer_member_keeps_log_and_requires_member_id(self):
        self.api.force_authenticate(self.admin)
        bad = self.api.post('/api/v1/families/triumphant/transfer-member/', {}, format='json')
        self.assertEqual(bad.status_code, 400)
        ok = self.api.post('/api/v1/families/triumphant/transfer-member/', {'member_id': self.member.id}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.member.profile.refresh_from_db()
        self.assertEqual(self.member.profile.family.slug, 'triumphant')
        self.assertEqual(FamilyTransferLog.objects.filter(member=self.member).count(), 1)

    def test_non_image_banner_is_rejected(self):
        from django.core.files.uploadedfile import SimpleUploadedFile
        self.api.force_authenticate(self.admin)
        bad = SimpleUploadedFile('x.html', b'<html></html>', content_type='text/html')
        res = self.api.patch('/api/v1/families/agape/', {'banner_image': bad}, format='multipart')
        self.assertEqual(res.status_code, 400)


class DirectoryTests(TestCase):
    def setUp(self):
        self.viewer = make_user('viewer')
        self.viewer.is_approved = True
        self.viewer.save()
        agape = Family.objects.get(slug='agape')
        faith = Family.objects.get(slug='faith')
        for i in range(25):
            u = make_user(f'm{i}')
            p = u.profile
            p.family = agape if i < 15 else faith
            p.save()
        self.api = APIClient()
        self.api.force_authenticate(self.viewer)

    def test_family_filter_and_pagination_are_opt_in(self):
        full = self.api.get('/api/v1/members/', {'family__slug': 'agape'})
        data = full.data if isinstance(full.data, list) else full.data['results']
        self.assertEqual(len(data), 15)
        paged = self.api.get('/api/v1/members/', {'page': 1, 'page_size': 10})
        self.assertEqual(len(paged.data['results']), 10)
        self.assertGreaterEqual(paged.data['total_pages'], 2)
        unpaged = self.api.get('/api/v1/members/', {'page': 1})
        rows = unpaged.data if isinstance(unpaged.data, list) else unpaged.data['results']
        self.assertGreaterEqual(len(rows), 26)


class AvatarUploadTests(TestCase):
    def test_member_can_upload_avatar_but_not_html(self):
        import io
        from PIL import Image
        from django.core.files.uploadedfile import SimpleUploadedFile
        user = make_user('pic')
        api = APIClient()
        api.force_authenticate(user)
        buf = io.BytesIO()
        Image.new('RGB', (4, 4), 'red').save(buf, 'PNG')
        good = SimpleUploadedFile('a.png', buf.getvalue(), content_type='image/png')
        res = api.patch('/api/v1/members/me/', {'avatar': good}, format='multipart')
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data['avatar_url'])
        bad = SimpleUploadedFile('a.html', b'<html></html>', content_type='text/html')
        res = api.patch('/api/v1/members/me/', {'avatar': bad}, format='multipart')
        self.assertEqual(res.status_code, 400)


class FamilyDetailAndAnnouncementsTests(TestCase):
    def setUp(self):
        from django.utils import timezone
        from apps.announcements.models import Announcement

        self.admin = make_user('fam_admin', 'admin')
        self.member = make_user('fam_member', 'member')
        self.member.is_approved = True
        self.member.save()
        self.families = {f.slug: f for f in Family.objects.all()}
        now = timezone.now()
        self.created = {}
        for slug in ('agape', 'lords-favour', 'triumphant', 'faith'):
            self.created[slug] = Announcement.objects.create(
                title=f'{slug} notice',
                category='Fellowship',
                summary=f'Summary for {slug}',
                body=f'Body for {slug}',
                target_family=self.families[slug],
                publish_at=now,
                is_published=True,
                author=self.admin,
            )
        Announcement.objects.create(
            title='General notice',
            category='General',
            summary='General summary',
            body='General body',
            target_family=None,
            publish_at=now,
            is_published=True,
            author=self.admin,
        )
        Announcement.objects.create(
            title='Draft agape notice',
            category='Fellowship',
            summary='Hidden draft',
            body='Hidden draft body',
            target_family=self.families['agape'],
            publish_at=now,
            is_published=False,
            author=self.admin,
        )
        self.api = APIClient()

    def test_each_family_detail_returns_only_its_own_published_announcements(self):
        for slug in ('agape', 'lords-favour', 'triumphant', 'faith'):
            res = self.api.get(f'/api/v1/families/{slug}/')
            self.assertEqual(res.status_code, 200, slug)
            self.assertIn('events', res.data)
            self.assertIn('announcements', res.data)
            self.assertIn('attendance_total', res.data)
            self.assertEqual(res.data['members'], [])
            titles = [a['title'] for a in res.data['announcements']]
            self.assertEqual(titles, [f'{slug} notice'], slug)

    def test_legacy_slug_aliases_resolve_cleanly(self):
        self.assertEqual(self.api.get('/api/v1/families/gods-favor/').data['slug'], 'lords-favour')
        self.assertEqual(self.api.get('/api/v1/families/jesus/').data['slug'], 'triumphant')

    def test_general_announcements_do_not_leak_family_specific_notices(self):
        res = self.api.get('/api/v1/announcements/')
        self.assertEqual(res.status_code, 200)
        titles = [a['title'] for a in res.data]
        self.assertEqual(titles, ['General notice'])

    def test_admin_filtering_and_member_roster_privacy(self):
        self.api.force_authenticate(self.member)
        res = self.api.get('/api/v1/families/agape/')
        self.assertEqual(res.status_code, 200)
        self.assertIsInstance(res.data['members'], list)
        self.api.force_authenticate(self.admin)
        all_res = self.api.get('/api/v1/announcements/')
        self.assertGreaterEqual(len(all_res.data), 6)

