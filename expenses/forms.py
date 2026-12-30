from django.contrib.auth.forms import AuthenticationForm

INVALID_LOGIN_MESSAGE = "Usuario o contraseña incorrectos"


class LoginForm(AuthenticationForm):
    """Django's login form with one message for every failed login.

    An unknown user, a wrong password and an inactive user all get the same
    text, so the page never reveals which accounts exist.
    """

    error_messages = {
        **AuthenticationForm.error_messages,
        "invalid_login": INVALID_LOGIN_MESSAGE,
        "inactive": INVALID_LOGIN_MESSAGE,
    }
