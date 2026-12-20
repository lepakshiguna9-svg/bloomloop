
import os
import requests


def api_request(method, path, payload=None):

    base_url = os.getenv(
        "BLOOMLOOP_API_URL",
        "http://127.0.0.1:8080"
    )

    headers = {
        "Content-Type": "application/json"
    }

    token = os.getenv("BLOOMLOOP_TEST_TOKEN")

    if token:
        headers["Authorization"] = "Bearer " + token

    return requests.request(
        method=method,
        url=base_url.rstrip("/") + path,
        json=payload,
        headers=headers,
        timeout=20
    )
