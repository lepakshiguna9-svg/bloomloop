import os
import pytest
import requests

BASE_URL = os.getenv(
    "BLOOMLOOP_API_URL",
    "http://127.0.0.1:8080"
).rstrip("/")


def api_request(method, path, headers=None):

    return requests.request(
        method,
        BASE_URL + path,
        headers=headers,
        timeout=15
    )


@pytest.fixture(scope="module")
def api_schema():

    response = api_request("GET", "/openapi.json")

    assert response.status_code == 200

    return response.json()


def test_backend_connection():

    response = api_request("GET", "/openapi.json")

    assert response.status_code == 200


def test_api_title(api_schema):

    assert api_schema["info"]["title"] == "BloomLoop API"


def test_api_version(api_schema):

    assert api_schema["info"]["version"] == "0.1.0"


def test_api_endpoints(api_schema):

    assert len(api_schema["paths"]) > 0


def test_versioned_endpoints(api_schema):

    assert any(
        path.startswith("/v1/")
        for path in api_schema["paths"]
    )


def test_missing_token():

    response = api_request("GET", "/v1/me")

    assert response.status_code == 401


def test_invalid_token():

    response = api_request(
        "GET",
        "/v1/me",
        {"Authorization": "Bearer invalid-test-token"}
    )

    assert response.status_code == 401


def test_empty_token():

    response = api_request(
        "GET",
        "/v1/me",
        {"Authorization": "Bearer"}
    )

    assert response.status_code == 401


def test_unknown_endpoint():

    response = api_request(
        "GET",
        "/qa-nonexistent-endpoint"
    )

    assert response.status_code == 404


def test_error_response():

    response = api_request("GET", "/v1/me")

    assert response.status_code == 401

    result = response.json()

    assert "error" in result
    assert "code" in result["error"]
    assert "message" in result["error"]
    assert "request_id" in result


@pytest.mark.parametrize("feature", [
    "Get processors",
    "Get events",
    "Waste forecasting",
    "Optimization",
    "Negative waste validation",
    "Empty optimization"
])
def test_business_api_pending(feature):

    pytest.skip(
        f"{feature}: awaiting verified API contract "
        "and authorized test credentials"
    )