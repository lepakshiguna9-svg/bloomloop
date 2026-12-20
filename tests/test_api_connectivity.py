from tests.api_client import api_request


def test_backend_connection():
    response = api_request("GET", "/openapi.json")
    assert response.status_code == 200


def test_api_title():
    response = api_request("GET", "/openapi.json")
    assert response.status_code == 200
    assert response.json()["info"]["title"] == "BloomLoop API"


def test_openapi_schema():
    response = api_request("GET", "/openapi.json")
    assert response.status_code == 200

    data = response.json()

    assert "openapi" in data
    assert "info" in data
    assert "paths" in data


def test_api_routes():
    response = api_request("GET", "/openapi.json")
    assert response.status_code == 200

    paths = response.json()["paths"]

    assert len(paths) > 0
    assert any(path.startswith("/v1/") for path in paths)


def test_unknown_endpoint():
    response = api_request("GET", "/qa-nonexistent-endpoint")
    assert response.status_code == 404