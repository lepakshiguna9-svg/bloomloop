"""Demo data for Bangalore. Mirrors optimization/sample_data.py so results are comparable.

Usage (from backend/api):
  python -m scripts.seed                 # uses STORAGE_BACKEND from env/.env
Also runs automatically on startup when SEED_ON_STARTUP=true with memory storage.

Seeded user ids (get tokens with POST /v1/dev/token in local mode):
  usr_admin (admin), usr_priya (organizer), usr_meera (decorator),
  usr_green / usr_earth (recyclers), usr_ravi / usr_anil (collectors)
"""
from __future__ import annotations

from datetime import timedelta

from app.auth import CurrentUser
from app.core.util import utcnow
from app.db import get_db
from app.schemas.batches import BatchCreate
from app.schemas.events import EventCreate
from app.schemas.partners import CollectorCreate, PartnerCreate, VerificationUpdate
from app.services import batches, events, partners
from app.services.common import new_item, save

USERS = [
    ("usr_admin", "admin", "BloomLoop Coordinator", "BloomLoop"),
    ("usr_priya", "organizer", "Priya Sharma", "Palace Grounds Hall B"),
    ("usr_meera", "decorator", "Meera Florals", "Meera Wedding Decor"),
    ("usr_green", "recycler", "Arjun Rao", "GreenCycle Recovery"),
    ("usr_earth", "recycler", "Lakshmi N", "EarthWorm Collective"),
    ("usr_ravi", "collector", "Ravi Kumar", "Ravi Logistics"),
    ("usr_anil", "collector", "Anil Gowda", "QuickHaul Bengaluru"),
]


def _user(user_id: str) -> CurrentUser:
    profile = get_db().get("users", user_id)
    return CurrentUser(user_id, profile.get("email"), profile["role"], profile)


def seed() -> dict:
    db = get_db()
    if db.get("users", "usr_admin"):
        return {"seeded": False, "reason": "already seeded"}
    for uid, role, name, org in USERS:
        save("users", new_item(user_id=uid, email=f"{uid}@example.test", role=role, display_name=name, org_name=org))

    green, earth = _user("usr_green"), _user("usr_earth")
    p = [
        (green, dict(name="GreenCycle Composting Unit", partner_type="compost", address="Electronic City Phase 1",
                     service_area={"label": "Electronic City", "location": {"lat": 12.8452, "lon": 77.6602}, "radius_km": 50},
                     accepted_flowers=[], capacity_kg=60, processing_cost_per_kg=0.8)),
        (green, dict(name="FloraGas Biodigester", partner_type="biogas", address="Peenya Industrial Area",
                     service_area={"label": "Peenya", "location": {"lat": 13.0285, "lon": 77.5197}, "radius_km": 40},
                     accepted_flowers=["rose", "lily", "carnation"], accepted_conditions=["fresh", "wilting"],
                     capacity_kg=40, processing_cost_per_kg=1.2)),
        (earth, dict(name="Artisan Dried Blends Co.", partner_type="upcycle", address="Indiranagar Craft Zone",
                     service_area={"label": "Indiranagar", "location": {"lat": 12.9784, "lon": 77.6408}, "radius_km": 30},
                     accepted_flowers=["rose", "marigold", "jasmine", "lavender"], accepted_conditions=["dried"],
                     capacity_kg=25, processing_cost_per_kg=2.5)),
        (earth, dict(name="EarthWorm Vermicompost Farm", partner_type="compost", address="Whitefield Agri-Park",
                     service_area={"label": "Whitefield", "location": {"lat": 12.9698, "lon": 77.7499}, "radius_km": 40},
                     accepted_flowers=[], accepted_conditions=["wilting", "dried", "damaged"],
                     capacity_kg=30, processing_cost_per_kg=0.6)),
        (earth, dict(name="Temple Garland Reuse Network", partner_type="reuse", address="Malleshwaram",
                     service_area={"label": "Malleshwaram", "location": {"lat": 13.0031, "lon": 77.5643}, "radius_km": 25},
                     accepted_flowers=["rose", "marigold", "jasmine", "tuberose"], accepted_conditions=["fresh"],
                     capacity_kg=20, processing_cost_per_kg=0.2)),
    ]
    admin = _user("usr_admin")
    approve = VerificationUpdate(verified=True, note="demo seed")
    for owner, data in p:
        created = partners.create_partner(owner, PartnerCreate(**data))
        partners.verify_partner(admin, created["partner_id"], approve)

    for owner, data in [
        ("usr_ravi", dict(name="Ravi Logistics (Tata Ace)", phone="+919800000003",
                          base_location={"lat": 12.9716, "lon": 77.5946}, service_radius_km=35, vehicle_capacity_kg=400)),
        ("usr_anil", dict(name="QuickHaul 3-wheeler", phone="+919800000004",
                          base_location={"lat": 12.9352, "lon": 77.6245}, service_radius_km=20, vehicle_capacity_kg=150)),
    ]:
        created = partners.create_collector(_user(owner), CollectorCreate(**data))
        partners.verify_collector(admin, created["collector_id"], approve)

    now = utcnow()
    start = now + timedelta(hours=1)
    priya, meera = _user("usr_priya"), _user("usr_meera")
    e1 = events.create(priya, EventCreate(
        name="Sharma-Iyer Wedding Reception", venue="Palace Grounds Hall B", address="Jayamahal Rd, Bengaluru",
        location={"lat": 13.0059, "lon": 77.5920}, date=start.date(), end_time=start, guest_count=600,
        decor={"level": "heavy", "items": {"garlands": 40, "centerpieces": 60, "stage_backdrops": 1, "mandaps": 1}}))
    e2 = events.create(meera, EventCreate(
        name="Reddy Sangeet Night", venue="Whitefield Garden Lawns", address="ITPL Main Rd, Whitefield",
        location={"lat": 12.9780, "lon": 77.7280}, date=start.date(), end_time=start, guest_count=250,
        decor={"level": "medium", "items": {"garlands": 10, "centerpieces": 20, "stage_backdrops": 1}}))

    for owner, ev, data in [
        (priya, e1, dict(flower_types=["rose"], condition="fresh", quantity_kg=50, hours=12)),
        (priya, e1, dict(flower_types=["lily", "carnation"], condition="wilting", quantity_kg=30, hours=18)),
        (meera, e2, dict(flower_types=["rose", "marigold", "jasmine"], condition="dried", quantity_kg=20, hours=24)),
        (meera, e2, dict(flower_types=["rose"], condition="damaged", quantity_kg=15, hours=6)),
    ]:
        hours = data.pop("hours")
        batches.create(owner, ev["event_id"], BatchCreate(
            **data, available_from=start, available_until=start + timedelta(hours=hours)))
    return {"seeded": True, "users": [u[0] for u in USERS]}


if __name__ == "__main__":
    print(seed())
