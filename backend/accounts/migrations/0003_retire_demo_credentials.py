from django.db import migrations

from accounts.legacy_passwords import LEGACY_DEMO_PASSWORDS, retire_demo_password


def disable_demo_credentials(apps, schema_editor):
    users = apps.get_model("auth", "User").objects.using(schema_editor.connection.alias)
    for user in users.filter(username__in=LEGACY_DEMO_PASSWORDS):
        replacement = retire_demo_password(user.username, user.password)
        if replacement != user.password:
            users.filter(pk=user.pk).update(password=replacement)


class Migration(migrations.Migration):
    dependencies = [("accounts", "0002_userprofile_avatar_url")]
    operations = [migrations.RunPython(disable_demo_credentials, migrations.RunPython.noop)]
