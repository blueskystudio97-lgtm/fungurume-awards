import os

import requests
from django.contrib.auth import login, logout
from django.contrib.auth.models import User
from django.shortcuts import redirect, render
from django.views import View


def supabase_config():
    url = os.getenv("SUPABASE_URL", "").rstrip("/")
    anon_key = os.getenv("SUPABASE_ANON_KEY", "")
    if not url or not anon_key:
        raise RuntimeError("SUPABASE_URL and SUPABASE_ANON_KEY are required")
    return url, anon_key


class SupabaseLoginView(View):
    def get(self, request):
        if request.user.is_authenticated:
            return redirect("/admin/")
        return render(request, "login.html")

    def post(self, request):
        email = request.POST.get("email", "").strip()
        password = request.POST.get("password", "")
        if not email or not password:
            return render(request, "login.html", {"error": "Email et mot de passe requis."})

        try:
            url, anon_key = supabase_config()
            auth_headers = {"apikey": anon_key, "Content-Type": "application/json"}
            auth_response = requests.post(
                f"{url}/auth/v1/token?grant_type=password",
                headers=auth_headers,
                json={"email": email, "password": password},
                timeout=15,
            )
            if auth_response.status_code != 200:
                return render(request, "login.html", {"error": "Identifiants invalides."})

            access_token = auth_response.json().get("access_token")
            if not access_token:
                return render(request, "login.html", {"error": "Session Supabase invalide."})

            role_response = requests.post(
                f"{url}/rest/v1/rpc/is_admin",
                headers={
                    "apikey": anon_key,
                    "Authorization": f"Bearer {access_token}",
                    "Content-Type": "application/json",
                },
                json={},
                timeout=15,
            )
            if role_response.status_code != 200 or role_response.json() is not True:
                return render(request, "login.html", {"error": "Ce compte n'est pas administrateur."})

            user, _ = User.objects.update_or_create(
                email=email.lower(),
                defaults={
                    "username": email.lower(),
                    "is_staff": True,
                    "is_superuser": True,
                },
            )
            user.set_unusable_password()
            user.save()
            login(request, user, backend="django.contrib.auth.backends.ModelBackend")
            return redirect("/admin/")
        except (requests.RequestException, RuntimeError, ValueError):
            return render(request, "login.html", {"error": "Service d'authentification indisponible."})


def logout_view(request):
    logout(request)
    return redirect("/login/")
