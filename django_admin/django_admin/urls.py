from django.contrib import admin
from django.urls import path
from .views import SupabaseLoginView, logout_view

urlpatterns = [
    path("login/", SupabaseLoginView.as_view(), name="login"),
    path("logout/", logout_view, name="logout"),
    path("admin/", admin.site.urls),
]
