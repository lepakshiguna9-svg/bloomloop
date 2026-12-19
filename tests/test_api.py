import os
import json
import pytest
import requests

from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"

BASE_URL = os.getenv("BLOOMLOOP_API_URL")
TOKEN = os.getenv("BLOOMLOOP_TEST_TOKEN")

pytestmark = pytest.mark.skipif(
    not BASE_URL,
    reason="Backend API URL is not configured"
)

HEADERS = {
    "Content-Type": "application/json"
}

if TOKEN:
    HEADERS["Authorization"] = "Bearer " + TOKEN

def api_url(path):
    return BASE_URL.rstrip("/") + path

def load_data(filename):
    with open(DATA / filename) as file:
        return json.load(file)

def test_get_processors():

    response = requests.get(
        api_url("/processors"),
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code == 200

def test_get_events():

    response = requests.get(
        api_url("/events"),
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code == 200

def test_forecast_api():

    payload = {
        "guest_count": 400,
        "decoration_level": "High"
    }

    response = requests.post(
        api_url("/forecast"),
        json=payload,
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code == 200

    result = response.json()

    assert result["estimated_waste_kg"] >= 0

def test_optimize_api():

    payload = {
        "batches": load_data("flower_batches.json"),
        "processors": load_data("processors.json")
    }

    response = requests.post(
        api_url("/optimize"),
        json=payload,
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code == 200

    result = response.json()

    assert result["allocated_kg"] == pytest.approx(550)
    assert result["unallocated_kg"] == pytest.approx(50)

def test_invalid_input():

    payload = {
        "batches": [
            {
                "batch_id": "INVALID",
                "condition": "Fresh",
                "weight_kg": -100
            }
        ],
        "processors": load_data("processors.json")
    }

    response = requests.post(
        api_url("/optimize"),
        json=payload,
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code in [400, 422]

def test_empty_optimization():

    payload = {
        "batches": [],
        "processors": []
    }

    response = requests.post(
        api_url("/optimize"),
        json=payload,
        headers=HEADERS,
        timeout=15
    )

    assert response.status_code == 200

    result = response.json()

    assert result["allocated_kg"] == 0