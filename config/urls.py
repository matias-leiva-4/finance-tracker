"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""

from django.contrib import admin
from django.contrib.auth.views import LoginView, LogoutView
from django.urls import include, path

from expenses.forms import LoginForm

urlpatterns = [
    path("admin/", admin.site.urls),
    # Listed before django.contrib.auth.urls so that these two win over its own.
    path(
        "accounts/login/",
        LoginView.as_view(authentication_form=LoginForm),
        name="login",
    ),
    # Here and not in LOGOUT_REDIRECT_URL, which would change the admin's logout too.
    path(
        "accounts/logout/", LogoutView.as_view(next_page="login"), name="logout"
    ),
    path("accounts/", include("django.contrib.auth.urls")),
    path("api/", include("expenses.urls")),
]
