from uuid import uuid4

from django.conf import settings
from django.contrib.auth import login
from django.contrib.auth.models import User
from django.http import JsonResponse
from django.middleware.csrf import get_token
from google.auth.exceptions import GoogleAuthError, TransportError
from google.auth.transport.requests import Request
from google.oauth2.id_token import verify_oauth2_token

from accounts.models import UserProfile
from movies.api_views import account, endpoint, required_text


@endpoint("POST", anonymous=True)
def google_auth(request, data):
    if not settings.GOOGLE_CLIENT_ID:
        return JsonResponse({"error": "Google sign-in is not configured."}, status=503)
    credential = required_text(data, "credential")
    try:
        claims = verify_oauth2_token(credential, Request(), settings.GOOGLE_CLIENT_ID)
    except TransportError:
        return JsonResponse({"error": "Google is temporarily unavailable."}, status=503)
    except (GoogleAuthError, ValueError):
        return JsonResponse({"error": "Google sign-in could not be verified."}, status=401)
    subject, email = claims.get("sub"), claims.get("email")
    if not subject or not email or claims.get("email_verified") is not True:
        return JsonResponse({"error": "A verified Google account is required."}, status=401)

    if data.get("link") is True:
        user = request.user
        if not user.is_authenticated or not user.check_password(data.get("password", "")):
            return JsonResponse({"error": "Confirm your WatchWise password to link Google."}, status=403)
        profile = UserProfile.objects.select_for_update().get(user=user)
        if profile.google_subject and profile.google_subject != subject:
            return JsonResponse({"error": "This account already has a Google identity."}, status=409)
        if UserProfile.objects.filter(google_subject=subject).exclude(pk=profile.pk).exists():
            return JsonResponse({"error": "This Google account is already linked."}, status=409)
    else:
        profile = UserProfile.objects.select_related("user").filter(google_subject=subject).first()
        if profile:
            user = profile.user
        else:
            if User.objects.filter(email__iexact=email).exists():
                return JsonResponse({"error": "Sign in with your WatchWise password and link Google from your profile."}, status=409)
            user = User.objects.create_user(username="viewer_" + uuid4().hex[:16], email=email)
            profile = user.profile
    if not user.is_active:
        return JsonResponse({"error": "This account is disabled."}, status=403)
    if not profile.google_subject:
        profile.google_subject = subject
        profile.save(update_fields=["google_subject"])
    login(request, user)
    return JsonResponse({"user": account(user, profile), "csrf": get_token(request)})
