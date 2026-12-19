import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"

BASE_RATE = 0.25

MULTIPLIERS = {
    "Low": 0.8,
    "Medium": 1.0,
    "High": 1.5
}


def forecast_waste(guests, decoration):

    if guests <= 0:
        raise ValueError("Guest count must be positive")

    if decoration not in MULTIPLIERS:
        raise ValueError("Invalid decoration level")

    return round(
        guests * BASE_RATE * MULTIPLIERS[decoration],
        2
    )


def evaluate_forecast():

    with open(DATA / "events.json", encoding="utf-8") as file:
        events = json.load(file)

    errors = []

    print("\nBLOOMLOOP FORECAST VALIDATION")
    print("-" * 50)

    for event in events:

        predicted = forecast_waste(
            event["guest_count"],
            event["decoration_level"]
        )

        actual = event["actual_waste_kg"]

        error = abs(actual - predicted)
        errors.append(error)

        print("Event:", event["event_id"])
        print("Predicted:", predicted, "kg")
        print("Actual:", actual, "kg")
        print("Absolute error:", error, "kg")
        print("-" * 50)

    mae = sum(errors) / len(errors)

    print("Mean Absolute Error:", round(mae, 2), "kg")


if __name__ == "__main__":
    evaluate_forecast()