from django.db import models
from django.contrib.auth.models import User


class UserProfile(models.Model):
    """
    Extends Django's default User model
    """

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile"
    )

    # Optional profile data
    avatar_url = models.URLField(max_length=500, blank=True)
    google_subject = models.CharField(max_length=255, null=True, blank=True, unique=True, editable=False)
    bio = models.TextField(blank=True)

    profile_image = models.ImageField(
        upload_to="profiles/",
        blank=True,
        null=True
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.user.username


class CatalogOwner(models.Model):
    id = models.PositiveSmallIntegerField(primary_key=True, default=1, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE)

    class Meta:
        constraints = [models.CheckConstraint(check=models.Q(id=1), name="single_catalog_owner")]

    @classmethod
    def can_add(cls, user):
        return user.is_authenticated and cls.objects.filter(user_id=user.pk).exists()
