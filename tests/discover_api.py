from tests.api_client import api_request

response = api_request("GET", "/openapi.json")
response.raise_for_status()

schema = response.json()

print("\nBLOOMLOOP API ENDPOINTS")
print("=" * 60)

for path, methods in schema["paths"].items():
    for method, details in methods.items():

        if method in ["get", "post", "put", "patch", "delete"]:

            print(method.upper(), path)
            print("Description:", details.get("summary", ""))
            print("Responses:", list(details["responses"]))
            print("-" * 60)