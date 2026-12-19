import pytest

from tests.forecast_validator import forecast_waste


def test_low_decoration():
    assert forecast_waste(400, "Low") == 80


def test_medium_decoration():
    assert forecast_waste(400, "Medium") == 100


def test_high_decoration():
    assert forecast_waste(400, "High") == 150


def test_zero_guests():
    with pytest.raises(ValueError):
        forecast_waste(0, "High")


def test_negative_guests():
    with pytest.raises(ValueError):
        forecast_waste(-100, "Medium")


def test_invalid_decoration():
    with pytest.raises(ValueError):
        forecast_waste(400, "Unknown")


def test_increasing_guest_count():
    small = forecast_waste(200, "High")
    large = forecast_waste(500, "High")

    assert large > small