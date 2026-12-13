"""Pytest session isolation: enable deterministic offline test fixtures inside pytest only."""

import os

import pytest

from app.core.config import get_settings


@pytest.fixture(autouse=True, scope="session")
def _enable_mock_fixtures_for_offline_pytest() -> None:
    os.environ["ENABLE_MOCK_DATA"] = "true"
    get_settings.cache_clear()
