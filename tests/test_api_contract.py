import pytest
from tests.api_client import api_request


@pytest.fixture(scope="module")
def schema():

    response = api_request("GET", "/openapi.json")
    assert response.status_code == 200

    return response.json()


def test_api_version(schema):

    assert schema["info"]["version"] == "0.1.0"


def test_api_paths_exist(schema):

    assert len(schema["paths"]) > 0


def test_versioned_endpoints(schema):

    assert any(
        path.startswith("/v1/")
        for path in schema["paths"]
    )


def test_documented_responses(schema):

    for path, methods in schema["paths"].items():

        for method, details in methods.items():

            if method in [
                "get", "post", "put", "patch", "delete"
            ]:

                assert "responses" in details, path
                assert len(details["responses"]) > 0


def test_operation_ids_unique(schema):

    operation_ids = []

    for methods in schema["paths"].values():

        for method, details in methods.items():

            if method in [
                "get", "post", "put", "patch", "delete"
            ]:

                operation_id = details.get("operationId")

                if operation_id:
                    operation_ids.append(operation_id)

    assert len(operation_ids) == len(set(operation_ids))


def test_recovery_verification_endpoint(schema):

    path = "/v1/recovery-records/{recovery_id}/verify"

    assert path in schema["paths"]
    assert "post" in schema["paths"][path]


def test_local_upload_endpoint(schema):

    assert "/v1/_local-uploads" in schema["paths"]

    assert "post" in schema["paths"][
        "/v1/_local-uploads"
    ]


def test_development_token_endpoint(schema):

    assert "/v1/dev/token" in schema["paths"]

    assert "post" in schema["paths"][
        "/v1/dev/token"
    ]