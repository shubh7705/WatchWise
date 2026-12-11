"""Copy WatchWise application records from SQLite to the configured PostgreSQL database."""
import argparse
from contextlib import closing
import json
from datetime import timezone as datetime_timezone
import os
from pathlib import Path
import sqlite3

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "WatchWise.settings")
import django

django.setup()
from django.contrib.auth.models import Group as AuthGroup, Permission, User
from django.contrib.contenttypes.models import ContentType
from django.db import connection, transaction
from django.db.models import JSONField
from django.utils import timezone

from accounts.legacy_passwords import retire_demo_password
from accounts.models import UserProfile
from groups.models import Group, GroupComment, GroupPost
from movies.models import Genre, Movie, Playlist, WatchHistory, SQLiteImportRecord
from reviews.models import Review


# Dependencies first, including the authorization tables used by Django users.
MODELS = (ContentType, Permission, AuthGroup, User, UserProfile, Genre, Movie, Review,
          WatchHistory, Playlist, Group, GroupPost, GroupComment)
NATURAL_KEYS = {
    ContentType: ("app_label", "model"), Permission: ("content_type_id", "codename"),
    AuthGroup: ("name",), User: ("username",), UserProfile: ("user_id",),
    Genre: ("tmdb_id",), Movie: ("tmdb_id",), Review: ("user_id", "movie_id"),
    WatchHistory: ("user_id", "movie_id"), Group: ("name",),
}


@transaction.atomic
def transfer(source, source_name):
    ids = {}
    for model in MODELS:
        table = model._meta.db_table
        ids[model] = {}
        for row in source.execute(f'SELECT * FROM "{table}" ORDER BY id'):
            values = {}
            for field in model._meta.concrete_fields:
                if field.primary_key or field.column not in row.keys():
                    continue
                value = row[field.column]
                if value is not None:
                    if field.is_relation:
                        value = ids[field.related_model][value]
                    elif isinstance(field, JSONField):
                        value = json.loads(value)
                    else:
                        value = field.to_python(value)
                        if field.get_internal_type() == "DateTimeField" and timezone.is_naive(value):
                            value = timezone.make_aware(value, datetime_timezone.utc)
                values[field.attname] = value

            mapping = SQLiteImportRecord.objects.filter(source=source_name, table=table, source_id=row["id"]).first()
            keys = NATURAL_KEYS.get(model, ())
            existing = None
            if mapping:
                existing = model.objects.get(pk=mapping.target_id)
            elif keys and all(values.get(k) is not None for k in keys):
                existing = model.objects.filter(**{k: values[k] for k in keys}).first()
            if model is User:
                encoded = values["password"]
                values["password"] = retire_demo_password(values["username"], encoded)
                if existing and not existing.has_usable_password() and (values["password"] != encoded or encoded.startswith("!")):
                    values["password"] = existing.password
            if existing and not mapping and model is User and existing.password != values["password"]:
                raise ValueError("An existing username has different credentials. Resolve the account conflict before importing.")
            if existing:
                target = existing
            else:
                target = model.objects.create(**values)
            # QuerySet.update preserves source auto_now/auto_now_add timestamps.
            model.objects.filter(pk=target.pk).update(**values)
            ids[model][row["id"]] = target.pk
            if not mapping:
                SQLiteImportRecord.objects.create(source=source_name, table=table, source_id=row["id"], target_id=target.pk)

    for model in MODELS:
        for field in model._meta.local_many_to_many:
            through = field.remote_field.through
            owner = through._meta.get_field(field.m2m_field_name()).column
            related = through._meta.get_field(field.m2m_reverse_field_name()).column
            links = {}
            for row in source.execute(f'SELECT "{owner}", "{related}" FROM "{through._meta.db_table}"'):
                links.setdefault(row[0], []).append(ids[field.related_model][row[1]])
            for source_id, target_id in ids[model].items():
                manager = getattr(model(pk=target_id), field.name)
                manager.set(links.get(source_id, []))
    return sum(len(items) for items in ids.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    default = Path(__file__).resolve().parent / "db.sqlite3"
    if not default.exists() and Path("db.sqlite3").is_file():
        default = Path("db.sqlite3")
    parser.add_argument("sqlite_file", type=Path, nargs="?", default=default)
    parser.add_argument("--source-name", default="watchwise", help="Use the same name when retrying the same source.")
    args = parser.parse_args()
    if connection.vendor != "postgresql":
        parser.error("DATABASE_URL must point to PostgreSQL.")
    uri = args.sqlite_file.resolve().as_uri() + "?mode=ro"
    with closing(sqlite3.connect(uri, uri=True)) as source:
        source.row_factory = sqlite3.Row
        source.execute("BEGIN")
        count = transfer(source, args.source_name)
    print(f"Committed {count} records and their relationships.")


if __name__ == "__main__":
    main()
