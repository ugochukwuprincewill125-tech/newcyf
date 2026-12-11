from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, AuthenticationFailed


class OptionalJWTAuthentication(JWTAuthentication):
    """Do not block public (AllowAny) endpoints when an invalid/expired token is sent.

    DRF raises on authentication failures before permissions run, so a stale token in the
    Authorization header would turn public endpoints (events, families, login, etc.) into 401s.
    We only swallow JWT credential errors; other auth backends can still authenticate.
    """

    def authenticate(self, request):
        header = self.get_header(request)
        if header is None:
            return None
        raw_token = self.get_raw_token(header)
        if raw_token is None:
            return None
        try:
            validated_token = self.get_validated_token(raw_token)
        except (InvalidToken, AuthenticationFailed):
            return None
        return self.get_user(validated_token), validated_token
