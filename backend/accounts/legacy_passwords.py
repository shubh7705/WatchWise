"""Recognize and retire the publicly distributed demo credentials."""
from django.contrib.auth.hashers import check_password, make_password

# Historical seed values are used only to invalidate matching password hashes.
LEGACY_DEMO_PASSWORDS = {'shubh': 'pass123', 'shubham': 'pass123', 'sanket': 'pass123', 'India': 'pass123', 'user1': 'pass123'}


def retire_demo_password(username, encoded):
    legacy = LEGACY_DEMO_PASSWORDS.get(username)
    if legacy and check_password(legacy, encoded):
        return make_password(None)
    return encoded
