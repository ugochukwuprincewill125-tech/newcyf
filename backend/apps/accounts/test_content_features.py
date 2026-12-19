import io
from datetime import date, timedelta

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.utils import timezone
from PIL import Image
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.announcements.models import Announcement
from apps.daily_manna.models import DailyManna
from apps.families.models import Family
from apps.games.models import Achievement, MemberAchievement
from apps.games.views import award_achievements
from apps.leadership.models import CurrentChaplain, HistoricalLeadershipRecord
from apps.media_gallery.models import MediaAlbum
from apps.members.models import MemberProfile
from apps.sermons.models import Sermon


def mk(name, role='member', family=None, points=0):
    user = User.objects.create_user(username=name, email=f'{name}@example.com', password='Pass12345!', role=role, is_approved=True)
    MemberProfile.objects.create(user=user, family=family, points=points)
    return user


def api_as(user=None):
    client = APIClient()
    if user:
        client.force_authenticate(user)
    return client


def png(name='a.png'):
    buf = io.BytesIO()
    Image.new('RGB', (4, 4), 'blue').save(buf, 'PNG')
    return SimpleUploadedFile(name, buf.getvalue(), content_type='image/png')


def html_file():
    return SimpleUploadedFile('x.html', b'<html></html>', content_type='text/html')


class ContentManagerRoleTests(TestCase):
    def setUp(self):
        self.cm = mk('cm', 'content_manager')
        self.member = mk('mem')
        self.admin = mk('adm', 'admin')
        self.super = mk('sup', 'super_admin')
        self.super.is_superuser = self.super.is_staff = True
        self.super.save()
        self.when = (timezone.now() + timedelta(days=3)).isoformat()
        self.end = (timezone.now() + timedelta(days=3, hours=2)).isoformat()

    def test_family_names_have_suffix(self):
        self.assertEqual(
            set(Family.objects.values_list('name', flat=True)),
            {'Agape Family', "Lord's Favour Family", 'Triumphant Family', 'Faith Family'},
        )

    def test_content_manager_manages_content_but_not_people(self):
        api = api_as(self.cm)
        ev = api.post('/api/v1/events/', {'title': 'Retreat', 'description': 'd', 'venue': 'Hall', 'start_at': self.when, 'end_at': self.end}, format='json')
        self.assertEqual(ev.status_code, 201, ev.data)
        sm = api.post('/api/v1/sermons/', {'title': 'S', 'speaker': 'P', 'sermon_date': '2026-01-04', 'scripture_references': 'John 1', 'description': 'd', 'audio_url': 'https://example.com/a.mp3'}, format='json')
        self.assertEqual(sm.status_code, 201, sm.data)
        self.assertEqual(api.get('/api/v1/auth/users/').status_code, 403)
        self.assertEqual(api.post(f'/api/v1/auth/users/{self.member.id}/assign-role/', {'role': 'admin'}, format='json').status_code, 403)
        self.assertEqual(api.get('/api/v1/auth/audit-logs/').status_code, 403)

    def test_content_manager_sees_drafts_member_does_not(self):
        Sermon.objects.create(title='Draft', speaker='P', sermon_date=date.today(), scripture_references='x', description='d', is_published=False)
        titles = lambda user: [s['title'] for s in (lambda d: d['results'] if isinstance(d, dict) else d)(api_as(user).get('/api/v1/sermons/').data)]
        self.assertIn('Draft', titles(self.cm))
        self.assertNotIn('Draft', titles(self.member))
        self.assertNotIn('Draft', titles(None))

    def test_ordinary_member_cannot_create_content(self):
        api = api_as(self.member)
        self.assertEqual(api.post('/api/v1/sermons/', {'title': 'S'}, format='json').status_code, 403)
        self.assertEqual(api.post('/api/v1/events/', {'title': 'E'}, format='json').status_code, 403)

    def test_only_super_admin_can_assign_content_manager(self):
        self.assertEqual(api_as(self.admin).post(f'/api/v1/auth/users/{self.member.id}/assign-role/', {'role': 'content_manager'}, format='json').status_code, 403)
        ok = api_as(self.super).post(f'/api/v1/auth/users/{self.member.id}/assign-role/', {'role': 'content_manager'}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.member.refresh_from_db()
        self.assertEqual(self.member.role, 'content_manager')
        self.assertFalse(self.member.is_staff)

    def test_event_slug_dates_and_uploads(self):
        api = api_as(self.cm)
        base = {'title': 'Youth Night', 'description': 'd', 'venue': 'Hall', 'start_at': self.when, 'end_at': self.end}
        first = api.post('/api/v1/events/', base, format='json')
        second = api.post('/api/v1/events/', base, format='json')
        self.assertEqual((first.status_code, second.status_code), (201, 201))
        self.assertNotEqual(first.data['slug'], second.data['slug'])
        bad_dates = api.post('/api/v1/events/', {**base, 'end_at': base['start_at']}, format='json')
        self.assertEqual(bad_dates.status_code, 400)
        bad_banner = api.post('/api/v1/events/', {**base, 'banner': html_file()}, format='multipart')
        self.assertEqual(bad_banner.status_code, 400)
        good = api.post('/api/v1/events/', {**base, 'banner': png(), 'flyer': png('f.png')}, format='multipart')
        self.assertEqual(good.status_code, 201, good.data)
        self.assertTrue(good.data['banner_url'] and good.data['flyer_url'])

    def test_unpublished_event_hidden_publicly(self):
        api = api_as(self.cm)
        res = api.post('/api/v1/events/', {'title': 'Secret', 'description': 'd', 'venue': 'v', 'start_at': self.when, 'end_at': self.end, 'is_published': False}, format='json')
        self.assertEqual(res.status_code, 201)
        pub = api_as(None).get('/api/v1/events/').data
        pub = pub['results'] if isinstance(pub, dict) else pub
        self.assertNotIn('Secret', [e['title'] for e in pub])
        self.assertEqual(api_as(None).get(f"/api/v1/events/{res.data['slug']}/").status_code, 404)


class FamilyVisibilityTests(TestCase):
    def test_family_announcement_only_for_that_family(self):
        agape = Family.objects.get(slug='agape')
        faith = Family.objects.get(slug='faith')
        a, f, nobody = mk('a1', family=agape), mk('f1', family=faith), mk('n1')
        admin = mk('adm', 'admin')
        client = api_as(admin)
        for fam, title in [(agape, 'Agape only'), (faith, 'Faith only'), (None, 'Everyone')]:
            res = client.post('/api/v1/announcements/', {'title': title, 'summary': 's', 'body': 'b', 'publish_at': (timezone.now() - timedelta(minutes=1)).isoformat(), 'target_family': fam.id if fam else '', 'is_published': 'true', 'image': png()}, format='multipart')
            self.assertEqual(res.status_code, 201, res.data)
        def titles(user):
            d = api_as(user).get('/api/v1/announcements/').data
            return sorted(x['title'] for x in (d['results'] if isinstance(d, dict) else d))
        self.assertEqual(titles(a), ['Agape only', 'Everyone'])
        self.assertEqual(titles(f), ['Everyone', 'Faith only'])
        self.assertEqual(titles(nobody), ['Everyone'])
        self.assertEqual(titles(None), ['Everyone'])
        detail = Announcement.objects.get(title='Faith only')
        self.assertEqual(api_as(a).get(f'/api/v1/announcements/{detail.id}/').status_code, 404)


class DailyMannaAndGalleryTests(TestCase):
    def setUp(self):
        self.cm = mk('cm', 'content_manager')
        self.member = mk('mem')

    def test_future_or_unpublished_manna_hidden(self):
        base = dict(title='t', scripture_reference='Ps 1', scripture_text='x', reflection='r', prayer_points='p')
        DailyManna.objects.create(devotional_date=date.today(), **base)
        DailyManna.objects.create(devotional_date=date.today() + timedelta(days=2), **{**base, 'title': 'future'})
        DailyManna.objects.create(devotional_date=date.today() - timedelta(days=1), **{**base, 'title': 'draft'}, is_published=False)
        d = api_as(self.member).get('/api/v1/spiritual/daily-manna/').data
        titles = [x['title'] for x in (d['results'] if isinstance(d, dict) else d)]
        self.assertEqual(titles, ['t'])

    def test_manna_image_validated_and_duplicate_date_rejected(self):
        api = api_as(self.cm)
        payload = dict(devotional_date=str(date.today()), title='t', scripture_reference='Ps 1', scripture_text='x', reflection='r', prayer_points='p')
        self.assertEqual(api.post('/api/v1/spiritual/daily-manna/', {**payload, 'image': html_file()}, format='multipart').status_code, 400)
        self.assertEqual(api.post('/api/v1/spiritual/daily-manna/', {**payload, 'image': png()}, format='multipart').status_code, 201)
        self.assertEqual(api.post('/api/v1/spiritual/daily-manna/', payload, format='json').status_code, 400)

    def test_gallery_item_needs_file_or_video_link(self):
        album = MediaAlbum.objects.create(title='A', slug='a')
        api = api_as(self.cm)
        self.assertEqual(api.post('/api/v1/gallery/items/', {'album': album.id}, format='json').status_code, 400)
        ok = api.post('/api/v1/gallery/items/', {'album': album.id, 'video_url': 'https://www.youtube.com/watch?v=abc'}, format='json')
        self.assertEqual(ok.status_code, 201, ok.data)
        self.assertEqual(ok.data['media_type'], 'video')
        self.assertEqual(api.post('/api/v1/gallery/items/', {'album': album.id, 'file': html_file()}, format='multipart').status_code, 400)


class LeadershipTests(TestCase):
    def setUp(self):
        self.cm = mk('cm', 'content_manager')

    def test_current_vs_past_leaders_and_portrait_validation(self):
        api = api_as(self.cm)
        cur = api.post('/api/v1/leadership/archive/', {'full_name': 'Now Leader', 'office_role': 'president', 'office_title': 'President', 'years_of_service': '2026 - present', 'tenure_start_year': 2026, 'is_current': True, 'is_archived': False, 'display_order': 1}, format='json')
        self.assertEqual(cur.status_code, 201, cur.data)
        HistoricalLeadershipRecord.objects.create(full_name='Past Leader', office_role='president', office_title='President', years_of_service='2020-2022', tenure_start_year=2020, tenure_end_year=2022)
        names = lambda qs: [x['full_name'] for x in (lambda d: d['results'] if isinstance(d, dict) else d)(api_as(None).get('/api/v1/leadership/archive/', qs).data)]
        self.assertEqual(names({'is_current': 'true'}), ['Now Leader'])
        self.assertEqual(names({'is_current': 'false'}), ['Past Leader'])
        bad = api.post('/api/v1/leadership/archive/', {'full_name': 'X', 'office_role': 'executive', 'office_title': 'Ex', 'years_of_service': '2020', 'tenure_start_year': 2020, 'portrait': html_file()}, format='multipart')
        self.assertEqual(bad.status_code, 400)
        end_before = api.post('/api/v1/leadership/archive/', {'full_name': 'Y', 'office_role': 'executive', 'office_title': 'Ex', 'years_of_service': '2020', 'tenure_start_year': 2022, 'tenure_end_year': 2020}, format='json')
        self.assertEqual(end_before.status_code, 400)

    def test_retire_chaplain_moves_to_past(self):
        CurrentChaplain.objects.create(full_name='Rev. A', official_title='Chaplain', introduction='i', biography='b', tenure_start=date(2022, 1, 1))
        self.assertEqual(api_as(mk('mem')).post('/api/v1/leadership/current-chaplain/retire/').status_code, 403)
        res = api_as(self.cm).post('/api/v1/leadership/current-chaplain/retire/')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertFalse(CurrentChaplain.objects.exists())
        self.assertTrue(HistoricalLeadershipRecord.objects.filter(full_name='Rev. A', office_role='chaplain', is_current=False).exists())
        self.assertEqual(api_as(self.cm).post('/api/v1/leadership/current-chaplain/retire/').status_code, 404)


class PrayerPointAndAchievementTests(TestCase):
    def setUp(self):
        self.cm = mk('cm', 'content_manager')
        self.member = mk('mem', points=150)

    def test_prayer_points_are_separate_and_gated(self):
        api = api_as(self.cm)
        today = str(date.today())
        for title, when, pub in [('Live', today, True), ('Later', str(date.today() + timedelta(days=3)), True), ('Draft', today, False)]:
            res = api.post('/api/v1/prayer-points/', {'title': title, 'description': 'd', 'bible_reference': 'Phil 4:6', 'prayer_date': when, 'is_published': pub}, format='json')
            self.assertEqual(res.status_code, 201, res.data)
        d = api_as(self.member).get('/api/v1/prayer-points/').data
        self.assertEqual([x['title'] for x in (d['results'] if isinstance(d, dict) else d)], ['Live'])
        self.assertEqual(api_as(None).get('/api/v1/prayer-points/').status_code in (401, 403), True)
        self.assertEqual(api_as(self.member).post('/api/v1/prayer-points/', {'title': 'x'}, format='json').status_code, 403)
        mine = api_as(self.member).get('/api/v1/prayers/').data
        self.assertEqual(len(mine['results'] if isinstance(mine, dict) else mine), 0)

    def test_achievement_crud_and_awarding(self):
        api = api_as(self.cm)
        res = api.post('/api/v1/games/achievements/', {'name': 'Starter', 'description': 'First 100', 'points_threshold': 100}, format='json')
        self.assertEqual(res.status_code, 201, res.data)
        self.assertTrue(MemberAchievement.objects.filter(user=self.member, achievement_id=res.data['id']).exists())
        self.assertEqual(api_as(self.member).post('/api/v1/games/achievements/', {'name': 'Cheat', 'description': 'x', 'points_threshold': 0}, format='json').status_code, 403)
        listing = api_as(self.member).get('/api/v1/games/achievements/').data
        listing = listing['results'] if isinstance(listing, dict) else listing
        self.assertTrue(listing[0]['earned'])
        Achievement.objects.create(name='Big', description='x', points_threshold=500)
        self.assertEqual(award_achievements(self.member), [])
        MemberProfile.objects.filter(user=self.member).update(points=500)
        self.assertEqual([a.name for a in award_achievements(self.member)], ['Big'])
        self.assertEqual(award_achievements(self.member), [])
