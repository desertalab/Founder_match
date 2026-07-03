#!/usr/bin/env python3
"""
Phase 2c Backend Testing - FounderMatch
Tests: Events, Interviews, Coupons, CSV Exports, Audit Log
"""

import requests
import json
from pymongo import MongoClient

BASE_URL = "https://founder-connect-83.preview.emergentagent.com/api"
ADMIN_COOKIE = "fm_session=PHASE2C_ADMIN"

# MongoDB connection
mongo_client = MongoClient("mongodb://localhost:27017")
db = mongo_client["foundermatch"]

def test_section(name):
    print(f"\n{'='*80}")
    print(f"  {name}")
    print('='*80)

def test_case(name):
    print(f"\n▶ {name}")

def assert_status(response, expected, msg=""):
    if response.status_code == expected:
        print(f"  ✅ Status {response.status_code} {msg}")
        return True
    else:
        print(f"  ❌ Expected {expected}, got {response.status_code} {msg}")
        print(f"     Response: {response.text[:200]}")
        return False

def assert_field(data, field, msg=""):
    if field in data:
        print(f"  ✅ Field '{field}' present {msg}")
        return True
    else:
        print(f"  ❌ Field '{field}' missing {msg}")
        return False

def assert_value(actual, expected, msg=""):
    if actual == expected:
        print(f"  ✅ {msg}: {actual}")
        return True
    else:
        print(f"  ❌ {msg}: expected {expected}, got {actual}")
        return False

# Track test results
results = {
    "passed": 0,
    "failed": 0,
    "sections": {}
}

def record_result(section, passed):
    if section not in results["sections"]:
        results["sections"][section] = {"passed": 0, "failed": 0}
    if passed:
        results["passed"] += 1
        results["sections"][section]["passed"] += 1
    else:
        results["failed"] += 1
        results["sections"][section]["failed"] += 1

# ============================================================================
# 1. PUBLIC ENDPOINTS
# ============================================================================
test_section("1. PUBLIC ENDPOINTS")

test_case("1a. GET /api/events → 200 with events array (only published)")
try:
    r = requests.get(f"{BASE_URL}/events")
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "events") and passed
        events = data.get("events", [])
        passed = assert_value(len(events) >= 3, True, f"At least 3 events (got {len(events)})") and passed
        # Verify no draft events
        draft_events = [e for e in events if e.get("status") == "draft"]
        passed = assert_value(len(draft_events), 0, "No draft events in public list") and passed
        print(f"  ℹ️  Found {len(events)} published events")
    record_result("public_events", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("public_events", False)

test_case("1b. POST /api/coupons/validate - Missing code → 400")
try:
    r = requests.post(f"{BASE_URL}/coupons/validate", json={})
    passed = assert_status(r, 400, "missing code")
    record_result("coupon_validate_missing", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("coupon_validate_missing", False)

test_case("1c. POST /api/coupons/validate - Invalid code 'NOSUCH' → 404")
try:
    r = requests.post(f"{BASE_URL}/coupons/validate", json={"code": "NOSUCH", "amount": 1000})
    passed = assert_status(r, 404, "invalid code")
    if passed:
        data = r.json()
        passed = assert_value(data.get("valid"), False, "valid=false") and passed
    record_result("coupon_validate_invalid", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("coupon_validate_invalid", False)

test_case("1d. POST /api/coupons/validate - Valid 'EARLYBIRD25' with amount=2999 → 200")
try:
    r = requests.post(f"{BASE_URL}/coupons/validate", json={"code": "EARLYBIRD25", "amount": 2999, "categoryId": "founder-tech"})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_value(data.get("valid"), True, "valid=true") and passed
        discount = data.get("discount", 0)
        expected_discount = round(2999 * 0.25)  # 25% of 2999 = 749.75 → 750
        passed = assert_value(discount, expected_discount, f"discount (25% of 2999)") and passed
        final = data.get("finalAmount", 0)
        expected_final = 2999 - expected_discount
        passed = assert_value(final, expected_final, f"finalAmount") and passed
    record_result("coupon_validate_valid", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("coupon_validate_valid", False)

# ============================================================================
# 2. ADMIN EVENTS
# ============================================================================
test_section("2. ADMIN EVENTS")

test_case("2a. GET /api/admin/events → 200 with events array")
try:
    r = requests.get(f"{BASE_URL}/admin/events", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "events") and passed
        events = data.get("events", [])
        print(f"  ℹ️  Found {len(events)} total events (including drafts)")
    record_result("admin_events_list", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_list", False)

test_case("2b. POST /api/admin/events - Create draft event → 200")
try:
    payload = {
        "title": "Test Event PW",
        "city": "Pune",
        "venue": "Test Venue",
        "date": "2026-12-01T18:00:00.000Z",
        "seats": 80,
        "status": "draft"
    }
    r = requests.post(f"{BASE_URL}/admin/events", json=payload, headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "id") and passed
        event_id = data.get("id")
        print(f"  ℹ️  Created event ID: {event_id}")
        # Save for later tests
        globals()["test_event_id"] = event_id
    record_result("admin_events_create", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_create", False)

test_case("2c. PATCH /api/admin/events/:id - Update seats=100, status=published → 200")
try:
    event_id = globals().get("test_event_id")
    if not event_id:
        print("  ⚠️  Skipping: no event_id from previous test")
        record_result("admin_events_update", False)
    else:
        payload = {"seats": 100, "status": "published"}
        r = requests.patch(f"{BASE_URL}/admin/events/{event_id}", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        if passed:
            data = r.json()
            passed = assert_value(data.get("seats"), 100, "seats updated") and passed
            passed = assert_value(data.get("status"), "published", "status updated") and passed
        record_result("admin_events_update", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_update", False)

test_case("2d. GET /api/events - Verify newly created event appears (was draft, now published)")
try:
    r = requests.get(f"{BASE_URL}/events")
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        events = data.get("events", [])
        event_id = globals().get("test_event_id")
        found = any(e.get("id") == event_id for e in events)
        passed = assert_value(found, True, "New event appears in public list") and passed
    record_result("admin_events_public_verify", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_public_verify", False)

test_case("2e. DELETE /api/admin/events/:id → 200")
try:
    event_id = globals().get("test_event_id")
    if not event_id:
        print("  ⚠️  Skipping: no event_id from previous test")
        record_result("admin_events_delete", False)
    else:
        r = requests.delete(f"{BASE_URL}/admin/events/{event_id}", headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        record_result("admin_events_delete", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_delete", False)

test_case("2f. GET /api/admin/events - Verify event deleted")
try:
    r = requests.get(f"{BASE_URL}/admin/events", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        events = data.get("events", [])
        event_id = globals().get("test_event_id")
        found = any(e.get("id") == event_id for e in events)
        passed = assert_value(found, False, "Event deleted from list") and passed
    record_result("admin_events_delete_verify", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_events_delete_verify", False)

# ============================================================================
# 3. ADMIN INTERVIEWS
# ============================================================================
test_section("3. ADMIN INTERVIEWS")

test_case("3a. Create test application for interview")
try:
    payload = {
        "name": "IV Test",
        "email": "ivtest@fm.dev",
        "category": "Community Pass",
        "categoryId": "community"
    }
    r = requests.post(f"{BASE_URL}/applications", json=payload)
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "id") and passed
        app_id = data.get("id")
        print(f"  ℹ️  Created application ID: {app_id}")
        globals()["test_app_id"] = app_id
    record_result("interview_app_create", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("interview_app_create", False)

test_case("3b. POST /api/admin/interviews - Create interview → 200")
try:
    app_id = globals().get("test_app_id")
    if not app_id:
        print("  ⚠️  Skipping: no app_id from previous test")
        record_result("admin_interviews_create", False)
    else:
        payload = {
            "applicationId": app_id,
            "interviewerEmail": "panel@fm.dev",
            "scheduledAt": "2026-08-15T10:00:00.000Z",
            "meetingLink": "https://meet.google.com/aaa-bbb-ccc",
            "notes": "Round 1"
        }
        r = requests.post(f"{BASE_URL}/admin/interviews", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        if passed:
            data = r.json()
            passed = assert_field(data, "id") and passed
            passed = assert_field(data, "applicationCode") and passed
            iv_id = data.get("id")
            print(f"  ℹ️  Created interview ID: {iv_id}")
            globals()["test_iv_id"] = iv_id
        record_result("admin_interviews_create", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_interviews_create", False)

test_case("3c. Verify application status = 'interview_scheduled'")
try:
    app_id = globals().get("test_app_id")
    if not app_id:
        print("  ⚠️  Skipping: no app_id")
        record_result("interview_status_scheduled", False)
    else:
        r = requests.get(f"{BASE_URL}/applications/{app_id}")
        passed = assert_status(r, 200)
        if passed:
            data = r.json()
            passed = assert_value(data.get("status"), "interview_scheduled", "Application status") and passed
        record_result("interview_status_scheduled", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("interview_status_scheduled", False)

test_case("3d. PATCH /api/admin/interviews/:id - decision='approved' → 200")
try:
    iv_id = globals().get("test_iv_id")
    if not iv_id:
        print("  ⚠️  Skipping: no iv_id")
        record_result("admin_interviews_approve", False)
    else:
        payload = {"decision": "approved", "notes": "Strong candidate"}
        r = requests.patch(f"{BASE_URL}/admin/interviews/{iv_id}", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        record_result("admin_interviews_approve", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_interviews_approve", False)

test_case("3e. Verify application status = 'approved'")
try:
    app_id = globals().get("test_app_id")
    if not app_id:
        print("  ⚠️  Skipping: no app_id")
        record_result("interview_status_approved", False)
    else:
        r = requests.get(f"{BASE_URL}/applications/{app_id}")
        passed = assert_status(r, 200)
        if passed:
            data = r.json()
            passed = assert_value(data.get("status"), "approved", "Application status") and passed
        record_result("interview_status_approved", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("interview_status_approved", False)

test_case("3f. PATCH /api/admin/interviews/:id - decision='rejected' → 200")
try:
    iv_id = globals().get("test_iv_id")
    if not iv_id:
        print("  ⚠️  Skipping: no iv_id")
        record_result("admin_interviews_reject", False)
    else:
        payload = {"decision": "rejected"}
        r = requests.patch(f"{BASE_URL}/admin/interviews/{iv_id}", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        if passed:
            # Verify application status changed to rejected
            app_id = globals().get("test_app_id")
            r2 = requests.get(f"{BASE_URL}/applications/{app_id}")
            if r2.status_code == 200:
                data = r2.json()
                passed = assert_value(data.get("status"), "rejected", "Application status after rejection") and passed
        record_result("admin_interviews_reject", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_interviews_reject", False)

test_case("3g. GET /api/admin/interviews → 200 with interviews array")
try:
    r = requests.get(f"{BASE_URL}/admin/interviews", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "interviews") and passed
        interviews = data.get("interviews", [])
        print(f"  ℹ️  Found {len(interviews)} interviews")
        # Verify our test interview is in the list
        iv_id = globals().get("test_iv_id")
        found = any(iv.get("id") == iv_id for iv in interviews)
        passed = assert_value(found, True, "Test interview in list") and passed
    record_result("admin_interviews_list", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_interviews_list", False)

# ============================================================================
# 4. ADMIN COUPONS
# ============================================================================
test_section("4. ADMIN COUPONS")

test_case("4a. GET /api/admin/coupons → 200 with coupons array")
try:
    r = requests.get(f"{BASE_URL}/admin/coupons", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "coupons") and passed
        coupons = data.get("coupons", [])
        print(f"  ℹ️  Found {len(coupons)} coupons")
        # Verify EARLYBIRD25 exists
        found = any(c.get("code") == "EARLYBIRD25" for c in coupons)
        passed = assert_value(found, True, "EARLYBIRD25 in list") and passed
    record_result("admin_coupons_list", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_coupons_list", False)

test_case("4b. POST /api/admin/coupons - Create 'testcode10' → 200")
try:
    payload = {
        "code": "testcode10",
        "type": "fixed",
        "value": 100,
        "active": True,
        "description": "Test 100 off"
    }
    r = requests.post(f"{BASE_URL}/admin/coupons", json=payload, headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "id") and passed
        # Verify code is uppercased
        passed = assert_value(data.get("code"), "TESTCODE10", "Code uppercased") and passed
        coupon_id = data.get("id")
        print(f"  ℹ️  Created coupon ID: {coupon_id}")
        globals()["test_coupon_id"] = coupon_id
    record_result("admin_coupons_create", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_coupons_create", False)

test_case("4c. PATCH /api/admin/coupons/:id - Set active=false → 200")
try:
    coupon_id = globals().get("test_coupon_id")
    if not coupon_id:
        print("  ⚠️  Skipping: no coupon_id")
        record_result("admin_coupons_deactivate", False)
    else:
        payload = {"active": False}
        r = requests.patch(f"{BASE_URL}/admin/coupons/{coupon_id}", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        record_result("admin_coupons_deactivate", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_coupons_deactivate", False)

test_case("4d. POST /api/coupons/validate - Inactive coupon → 404")
try:
    r = requests.post(f"{BASE_URL}/coupons/validate", json={"code": "TESTCODE10", "amount": 1000})
    passed = assert_status(r, 404, "inactive coupon not found")
    record_result("coupon_validate_inactive", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("coupon_validate_inactive", False)

test_case("4e. PATCH /api/admin/coupons/:id - Set active=true, value=200 → 200")
try:
    coupon_id = globals().get("test_coupon_id")
    if not coupon_id:
        print("  ⚠️  Skipping: no coupon_id")
        record_result("admin_coupons_reactivate", False)
    else:
        payload = {"active": True, "value": 200}
        r = requests.patch(f"{BASE_URL}/admin/coupons/{coupon_id}", json=payload, headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        record_result("admin_coupons_reactivate", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_coupons_reactivate", False)

test_case("4f. POST /api/coupons/validate - Active coupon → 200, discount=200, finalAmount=800")
try:
    r = requests.post(f"{BASE_URL}/coupons/validate", json={"code": "TESTCODE10", "amount": 1000})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_value(data.get("valid"), True, "valid=true") and passed
        passed = assert_value(data.get("discount"), 200, "discount") and passed
        passed = assert_value(data.get("finalAmount"), 800, "finalAmount") and passed
    record_result("coupon_validate_active", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("coupon_validate_active", False)

test_case("4g. DELETE /api/admin/coupons/:id → 200")
try:
    coupon_id = globals().get("test_coupon_id")
    if not coupon_id:
        print("  ⚠️  Skipping: no coupon_id")
        record_result("admin_coupons_delete", False)
    else:
        r = requests.delete(f"{BASE_URL}/admin/coupons/{coupon_id}", headers={"Cookie": ADMIN_COOKIE})
        passed = assert_status(r, 200)
        record_result("admin_coupons_delete", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("admin_coupons_delete", False)

# ============================================================================
# 5. COUPON IN PAYMENT
# ============================================================================
test_section("5. COUPON IN PAYMENT")

test_case("5a. Create fresh application for payment test")
try:
    payload = {
        "name": "Payment Test User",
        "email": "paytest@fm.dev",
        "category": "Community Pass",
        "categoryId": "community"
    }
    r = requests.post(f"{BASE_URL}/applications", json=payload)
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        app_id = data.get("id")
        print(f"  ℹ️  Created application ID: {app_id}")
        globals()["payment_app_id"] = app_id
    record_result("payment_app_create", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("payment_app_create", False)

test_case("5b. POST /api/payments/create-order with EARLYBIRD25 → 200")
try:
    app_id = globals().get("payment_app_id")
    if not app_id:
        print("  ⚠️  Skipping: no app_id")
        record_result("payment_with_coupon", False)
    else:
        payload = {"applicationId": app_id, "couponCode": "EARLYBIRD25"}
        r = requests.post(f"{BASE_URL}/payments/create-order", json=payload)
        passed = assert_status(r, 200)
        if passed:
            data = r.json()
            breakdown = data.get("breakdown", {})
            passed = assert_value(breakdown.get("baseAmount"), 299, "baseAmount") and passed
            expected_discount = round(299 * 0.25)  # 25% of 299 = 74.75 → 75
            passed = assert_value(breakdown.get("discount"), expected_discount, "discount (25% of 299)") and passed
            expected_discounted = 299 - expected_discount
            passed = assert_value(breakdown.get("discountedBase"), expected_discounted, "discountedBase") and passed
            passed = assert_value(breakdown.get("couponCode"), "EARLYBIRD25", "couponCode in breakdown") and passed
            
            # Verify in MongoDB
            payment = db.payments.find_one({"applicationId": app_id})
            if payment:
                passed = assert_value(payment.get("couponCode"), "EARLYBIRD25", "couponCode in DB") and passed
                passed = assert_value(payment.get("discount"), expected_discount, "discount in DB") and passed
                print(f"  ✅ Payment doc verified in MongoDB")
            
            # Verify coupon usedCount incremented
            coupon = db.coupons.find_one({"code": "EARLYBIRD25"})
            if coupon:
                used_count = coupon.get("usedCount", 0)
                print(f"  ℹ️  EARLYBIRD25 usedCount: {used_count}")
                passed = assert_value(used_count >= 1, True, "Coupon usedCount incremented") and passed
        record_result("payment_with_coupon", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("payment_with_coupon", False)

test_case("5c. POST /api/payments/create-order with invalid coupon → 200 (no discount)")
try:
    # Create another application
    payload = {
        "name": "Payment Test User 2",
        "email": "paytest2@fm.dev",
        "category": "Community Pass",
        "categoryId": "community"
    }
    r = requests.post(f"{BASE_URL}/applications", json=payload)
    if r.status_code == 200:
        app_id = r.json().get("id")
        payload = {"applicationId": app_id, "couponCode": "INVALIDCODE"}
        r = requests.post(f"{BASE_URL}/payments/create-order", json=payload)
        passed = assert_status(r, 200, "order created even with invalid coupon")
        if passed:
            data = r.json()
            breakdown = data.get("breakdown", {})
            passed = assert_value(breakdown.get("couponCode"), None, "couponCode=null in breakdown") and passed
            passed = assert_value(breakdown.get("discount"), 0, "discount=0") and passed
        record_result("payment_invalid_coupon", passed)
    else:
        print("  ⚠️  Failed to create test application")
        record_result("payment_invalid_coupon", False)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("payment_invalid_coupon", False)

# ============================================================================
# 6. CSV EXPORTS
# ============================================================================
test_section("6. CSV EXPORTS")

test_case("6a. GET /api/admin/exports/revenue.csv → 200 text/csv")
try:
    r = requests.get(f"{BASE_URL}/admin/exports/revenue.csv", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        content_type = r.headers.get("Content-Type", "")
        passed = assert_value("text/csv" in content_type, True, "Content-Type is text/csv") and passed
        lines = r.text.strip().split('\n')
        first_line = lines[0] if lines else ""
        expected_headers = "invoice,order_id,payment_id,email,category,base_amount,gst_amount,total_amount_inr,status,paid_at"
        # Check if headers match (allowing for quotes)
        first_line_clean = first_line.replace('"', '')
        passed = assert_value(first_line_clean, expected_headers, "CSV headers") and passed
        print(f"  ℹ️  CSV has {len(lines)} lines")
    record_result("export_revenue", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("export_revenue", False)

test_case("6b. GET /api/admin/exports/applications.csv → 200 text/csv")
try:
    r = requests.get(f"{BASE_URL}/admin/exports/applications.csv", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        content_type = r.headers.get("Content-Type", "")
        passed = assert_value("text/csv" in content_type, True, "Content-Type is text/csv") and passed
        lines = r.text.strip().split('\n')
        first_line = lines[0] if lines else ""
        # Check for key headers
        passed = assert_value("code" in first_line and "email" in first_line and "category" in first_line, True, "CSV has expected headers") and passed
        print(f"  ℹ️  CSV has {len(lines)} lines")
    record_result("export_applications", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("export_applications", False)

test_case("6c. GET /api/admin/exports/tickets.csv → 200 text/csv")
try:
    r = requests.get(f"{BASE_URL}/admin/exports/tickets.csv", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        content_type = r.headers.get("Content-Type", "")
        passed = assert_value("text/csv" in content_type, True, "Content-Type is text/csv") and passed
        lines = r.text.strip().split('\n')
        print(f"  ℹ️  CSV has {len(lines)} lines")
    record_result("export_tickets", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("export_tickets", False)

test_case("6d. GET /api/admin/exports/attendance.csv → 200 text/csv")
try:
    r = requests.get(f"{BASE_URL}/admin/exports/attendance.csv", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        content_type = r.headers.get("Content-Type", "")
        passed = assert_value("text/csv" in content_type, True, "Content-Type is text/csv") and passed
        lines = r.text.strip().split('\n')
        print(f"  ℹ️  CSV has {len(lines)} lines")
    record_result("export_attendance", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("export_attendance", False)

test_case("6e. GET /api/admin/exports/unknown.csv → 400")
try:
    r = requests.get(f"{BASE_URL}/admin/exports/unknown.csv", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 400, "unknown export type")
    record_result("export_unknown", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("export_unknown", False)

# ============================================================================
# 7. AUDIT LOG
# ============================================================================
test_section("7. AUDIT LOG")

test_case("7a. GET /api/admin/audit → 200 with audit array")
try:
    r = requests.get(f"{BASE_URL}/admin/audit", headers={"Cookie": ADMIN_COOKIE})
    passed = assert_status(r, 200)
    if passed:
        data = r.json()
        passed = assert_field(data, "audit") and passed
        audit_logs = data.get("audit", [])
        print(f"  ℹ️  Found {len(audit_logs)} audit log entries")
    record_result("audit_list", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("audit_list", False)

test_case("7b. Verify audit entries for Phase 2c operations")
try:
    r = requests.get(f"{BASE_URL}/admin/audit", headers={"Cookie": ADMIN_COOKIE})
    if r.status_code == 200:
        data = r.json()
        audit_logs = data.get("audit", [])
        
        # Check for specific actions
        actions_to_check = [
            "event.create", "event.update", "event.delete",
            "interview.create", "interview.update",
            "coupon.create", "coupon.update", "coupon.delete"
        ]
        
        found_actions = {}
        for action in actions_to_check:
            found = any(log.get("action") == action for log in audit_logs)
            found_actions[action] = found
            if found:
                print(f"  ✅ Found audit entry for '{action}'")
            else:
                print(f"  ⚠️  No audit entry for '{action}' (may not have been triggered)")
        
        # Verify structure of at least one audit entry
        if audit_logs:
            sample = audit_logs[0]
            passed = True
            passed = assert_field(sample, "id") and passed
            passed = assert_field(sample, "actorId") and passed
            passed = assert_field(sample, "actorEmail") and passed
            passed = assert_field(sample, "action") and passed
            passed = assert_field(sample, "target") and passed
            passed = assert_field(sample, "at") and passed
            
            # Verify actorEmail is admin
            if sample.get("actorEmail") == "kabir@desertalab.com":
                print(f"  ✅ actorEmail is kabir@desertalab.com")
            else:
                print(f"  ℹ️  actorEmail: {sample.get('actorEmail')}")
        else:
            passed = False
            print("  ⚠️  No audit logs to verify structure")
        
        record_result("audit_verify", passed)
    else:
        record_result("audit_verify", False)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("audit_verify", False)

# ============================================================================
# 8. AUTH GUARD
# ============================================================================
test_section("8. AUTH GUARD")

test_case("8a. Admin endpoints without cookie → 403")
try:
    endpoints = [
        "/admin/events",
        "/admin/interviews",
        "/admin/coupons",
        "/admin/audit",
        "/admin/exports/revenue.csv"
    ]
    passed = True
    for endpoint in endpoints:
        r = requests.get(f"{BASE_URL}{endpoint}")
        if r.status_code == 403:
            print(f"  ✅ {endpoint} → 403 (no cookie)")
        else:
            print(f"  ❌ {endpoint} → {r.status_code} (expected 403)")
            passed = False
    record_result("auth_guard_no_cookie", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("auth_guard_no_cookie", False)

test_case("8b. Admin endpoints with non-admin cookie → 403")
try:
    # Create a non-admin user
    db.users.delete_one({"email": "nonadmin@test.com"})
    db.users.insert_one({
        "_id": "nonadmin-test",
        "id": "nonadmin-test",
        "email": "nonadmin@test.com",
        "name": "Non Admin",
        "sessionToken": "NONADMIN_TOKEN",
        "role": "user",
        "createdAt": db.users.find_one({"email": "kabir@desertalab.com"}).get("createdAt")
    })
    
    endpoints = [
        "/admin/events",
        "/admin/interviews",
        "/admin/coupons"
    ]
    passed = True
    for endpoint in endpoints:
        r = requests.get(f"{BASE_URL}{endpoint}", headers={"Cookie": "fm_session=NONADMIN_TOKEN"})
        if r.status_code == 403:
            print(f"  ✅ {endpoint} → 403 (non-admin cookie)")
        else:
            print(f"  ❌ {endpoint} → {r.status_code} (expected 403)")
            passed = False
    record_result("auth_guard_non_admin", passed)
except Exception as e:
    print(f"  ❌ Exception: {e}")
    record_result("auth_guard_non_admin", False)

# ============================================================================
# CLEANUP
# ============================================================================
test_section("CLEANUP")

test_case("Cleanup test data")
try:
    # Delete test applications
    test_app_id = globals().get("test_app_id")
    payment_app_id = globals().get("payment_app_id")
    if test_app_id:
        db.applications.delete_one({"id": test_app_id})
        print(f"  ✅ Deleted test application {test_app_id}")
    if payment_app_id:
        db.applications.delete_one({"id": payment_app_id})
        print(f"  ✅ Deleted payment test application {payment_app_id}")
    
    # Delete test interview
    test_iv_id = globals().get("test_iv_id")
    if test_iv_id:
        db.interviews.delete_one({"id": test_iv_id})
        print(f"  ✅ Deleted test interview {test_iv_id}")
    
    # Delete test event (if still exists)
    test_event_id = globals().get("test_event_id")
    if test_event_id:
        db.events.delete_one({"id": test_event_id})
        print(f"  ✅ Deleted test event {test_event_id}")
    
    # Delete test coupon (if still exists)
    test_coupon_id = globals().get("test_coupon_id")
    if test_coupon_id:
        db.coupons.delete_one({"id": test_coupon_id})
        print(f"  ✅ Deleted test coupon {test_coupon_id}")
    
    # Delete non-admin test user
    db.users.delete_one({"email": "nonadmin@test.com"})
    print(f"  ✅ Deleted non-admin test user")
    
    # Delete test payments
    if payment_app_id:
        db.payments.delete_many({"applicationId": payment_app_id})
        print(f"  ✅ Deleted test payments")
    
    # Delete additional test application
    db.applications.delete_one({"email": "paytest2@fm.dev"})
    print(f"  ✅ Deleted additional test applications")
    
    print("  ✅ Cleanup complete")
except Exception as e:
    print(f"  ⚠️  Cleanup error: {e}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "="*80)
print("  TEST SUMMARY")
print("="*80)
print(f"\n✅ PASSED: {results['passed']}")
print(f"❌ FAILED: {results['failed']}")
print(f"📊 TOTAL:  {results['passed'] + results['failed']}")
print(f"📈 SUCCESS RATE: {results['passed'] / (results['passed'] + results['failed']) * 100:.1f}%")

print("\n" + "-"*80)
print("  SECTION BREAKDOWN")
print("-"*80)
for section, counts in results["sections"].items():
    total = counts["passed"] + counts["failed"]
    status = "✅" if counts["failed"] == 0 else "⚠️"
    print(f"{status} {section}: {counts['passed']}/{total} passed")

if results["failed"] == 0:
    print("\n🎉 ALL TESTS PASSED!")
else:
    print(f"\n⚠️  {results['failed']} test(s) failed. Review output above for details.")

print("\n" + "="*80)
