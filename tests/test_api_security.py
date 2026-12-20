
import os
import pytest
import requests

BASE_URL = os.getenv(
    "BLOOMLOOP_API_URL",
    "http://127.0.0.1:8080"
).rstrip("/")


def test_backend_available():
    response = requests.get(
        BASE_URL + "/openapi.json",
        timeout=15
    )

    assert response.status_code == 200


def test_missing_token():
    response = requests.get(
        BASE_URL + "/v1/me",
        timeout=15
    )

    assert response.status_code == 401


def test_invalid_token():
    response = requests.get(
        BASE_URL + "/v1/me",
        headers={
            "Authorization": "Bearer invalid-test-token"
        },
        timeout=15
    )

    assert response.status_code == 401


def test_empty_token():
    response = requests.get(
        BASE_URL + "/v1/me",
        headers={
            "Authorization": "Bearer"
        },
        timeout=15
    )

    assert response.status_code == 401


def test_unknown_endpoint():
    response = requests.get(
        BASE_URL + "/v1/nonexistent-qa-endpoint",
        timeout=15
    )

    assert response.status_code == 404


def test_api_version():
    response = requests.get(
        BASE_URL + "/openapi.json",
        timeout=15
    )

    assert response.status_code == 200
    assert response.json()["info"]["version"] == "0.1.0"


def test_error_response_format():
    response = requests.get(
        BASE_URL + "/v1/me",
        timeout=15
    )

    assert response.status_code == 401

    result = response.json()

    assert "error" in result
    assert "code" in result["error"]
    assert "message" in result["error"]
    assert "request_id" in result
