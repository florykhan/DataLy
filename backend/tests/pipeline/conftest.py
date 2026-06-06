"""Pipeline test fixtures.

The pipeline tests operate on pandas DataFrames / files and a mocked DB, so
they don't need the relational schema. We override the parent autouse
``setup_database`` fixture because ``Dataset.columns`` uses Postgres JSONB,
which SQLite cannot render during ``create_all`` (a pre-existing limitation
unrelated to the pipeline layer).
"""

import pytest


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    yield
