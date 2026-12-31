from django.contrib.auth.models import User
from django.test import Client, TestCase
from django.urls import reverse


class LogoutTests(TestCase):
    url = "/accounts/logout/"

    def setUp(self):
        self.user = User.objects.create_superuser("owner")
        self.client.force_login(self.user)

    def test_a_post_signs_out_and_returns_to_the_login_page(self):
        response = self.client.post(self.url)

        self.assertRedirects(response, "/accounts/login/")
        self.assertEqual(self.client.get("/api/dashboard/").status_code, 403)

    def test_a_get_does_not_sign_out(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)

        self.assertEqual(self.client.get("/api/dashboard/").status_code, 200)

    def test_a_post_needs_the_token_that_any_read_gives(self):
        client = Client(enforce_csrf_checks=True)
        client.force_login(self.user)
        self.assertEqual(client.post(self.url).status_code, 403)

        client.get("/api/dashboard/")
        response = client.post(
            self.url, headers={"X-CSRFToken": client.cookies["csrftoken"].value}
        )

        self.assertRedirects(response, "/accounts/login/")

    def test_the_admin_keeps_its_own_page_after_signing_out(self):
        response = self.client.post(reverse("admin:logout"))

        self.assertEqual(response.status_code, 200)
        self.assertTemplateUsed(response, "registration/logged_out.html")
