#!/usr/bin/env python3
"""
FounderMatch Phase 2b Super Admin Backend API Test Suite
Tests all admin endpoints as per review_request
"""
import requests
import json
import os
from pymongo import MongoClient
from uuid import uuid4
from datetime import datetime

# Load environment variables
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://founder-connect-83.preview.emergentagent.com')
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'foundermatch')

API_BASE = f"{BASE_URL}/api"

# MongoDB client
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]

print(f"🧪 FounderMatch Phase 2b Super Admin Backend API Tests")
print(f"📍 Base URL: {API_BASE}")
print(f"🗄️  Database: {MONGO_URL}/{DB_NAME}")
print("=" * 80)

test_results = {
    "passed": [],
    "failed": [],
    "total": 0
}

def log_test(name, passed, details=""):
    test_results["total"] += 1
    if passed:
        test_results["passed"].append(name)
        print(f"✅ {name}")
        if details:
            print(f"   {details}")
    else:
        test_results["failed"].append(name)
        print(f"❌ {name}")
        if details:
            print(f"   {details}")

# ============================================================================
# SETUP: Insert test admin user
# ============================================================================
print("\n📋 SETUP: Insert test admin user")

admin_user_id = "admin-test-001"
admin_session_token = "ADMIN_TEST_TOKEN_002"
admin_email = "kabir@desertalab.com"

# Insert admin user
try:
    # Delete existing admin user first
    db.users.delete_many({"email": admin_email})
    
    # Insert fresh admin user
    db.users.insert_one({
        "_id": admin_user_id,
        "id": admin_user_id,
        "email": admin_email,
        "name": "Kabir Bishnoi",
        "picture": "",
        "sessionToken": admin_session_token,
        "role": "admin",
        "lastLogin": datetime.utcnow(),
        "createdAt": datetime.utcnow()
    })
    log_test("Setup - Insert admin user", True, f"Admin: {admin_email}")
except Exception as e:
    log_test("Setup - Insert admin user", False, f"Exception: {str(e)}")

# Insert non-admin user for testing
non_admin_user_id = "user-test-001"
non_admin_session_token = "USER_TEST_TOKEN"
non_admin_email = "testuser@example.com"

try:
    # Delete existing non-admin user first
    db.users.delete_many({"email": non_admin_email})
    
    # Insert fresh non-admin user
    db.users.insert_one({
        "_id": non_admin_user_id,
        "id": non_admin_user_id,
        "email": non_admin_email,
        "name": "Test User",
        "picture": "",
        "sessionToken": non_admin_session_token,
        "role": "user",
        "lastLogin": datetime.utcnow(),
        "createdAt": datetime.utcnow()
    })
    log_test("Setup - Insert non-admin user", True, f"User: {non_admin_email}")
except Exception as e:
    log_test("Setup - Insert non-admin user", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 1: Admin guard - GET /api/admin/overview WITHOUT cookie → 403
# ============================================================================
print("\n📋 TEST 1: Admin guard - no cookie")
try:
    resp = requests.get(f"{API_BASE}/admin/overview", timeout=10)
    
    if resp.status_code == 403:
        log_test("GET /api/admin/overview - no cookie → 403", True)
    else:
        log_test("GET /api/admin/overview - no cookie → 403", False, f"Expected 403, got {resp.status_code}")
except Exception as e:
    log_test("GET /api/admin/overview - no cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 2: Admin guard - GET /api/admin/overview WITH non-admin cookie → 403
# ============================================================================
print("\n📋 TEST 2: Admin guard - non-admin user")
try:
    cookies = {"fm_session": non_admin_session_token}
    resp = requests.get(f"{API_BASE}/admin/overview", cookies=cookies, timeout=10)
    
    if resp.status_code == 403:
        log_test("GET /api/admin/overview - non-admin cookie → 403", True)
    else:
        log_test("GET /api/admin/overview - non-admin cookie → 403", False, f"Expected 403, got {resp.status_code}")
except Exception as e:
    log_test("GET /api/admin/overview - non-admin cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 3: Admin guard - GET /api/admin/overview WITH admin cookie → 200
# ============================================================================
print("\n📋 TEST 3: Admin guard - admin user")
admin_cookies = {"fm_session": admin_session_token}

try:
    resp = requests.get(f"{API_BASE}/admin/overview", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        log_test("GET /api/admin/overview - admin cookie → 200", True)
    else:
        log_test("GET /api/admin/overview - admin cookie → 200", False, f"Expected 200, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/overview - admin cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 4: GET /api/admin/overview - check response structure
# ============================================================================
print("\n📋 TEST 4: GET /api/admin/overview - response structure")
try:
    resp = requests.get(f"{API_BASE}/admin/overview", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check required fields
        required_fields = ['users', 'applications', 'tickets', 'waitlist', 'paidCount', 'revenue', 'revenueDaily', 'apps', 'byCategory']
        missing_fields = [f for f in required_fields if f not in data]
        
        if missing_fields:
            log_test("GET /api/admin/overview - required fields", False, f"Missing: {missing_fields}")
        else:
            log_test("GET /api/admin/overview - required fields", True)
        
        # Check apps structure
        if 'apps' in data:
            apps = data['apps']
            apps_fields = ['pending', 'approved', 'paid', 'rejected', 'total']
            missing_apps_fields = [f for f in apps_fields if f not in apps]
            
            if missing_apps_fields:
                log_test("GET /api/admin/overview - apps structure", False, f"Missing: {missing_apps_fields}")
            else:
                log_test("GET /api/admin/overview - apps structure", True)
        
        # Check byCategory is array
        if 'byCategory' in data and isinstance(data['byCategory'], list):
            log_test("GET /api/admin/overview - byCategory is array", True)
            
            # Check byCategory items have category and count
            if len(data['byCategory']) > 0:
                first_cat = data['byCategory'][0]
                if 'category' in first_cat and 'count' in first_cat:
                    log_test("GET /api/admin/overview - byCategory structure", True)
                else:
                    log_test("GET /api/admin/overview - byCategory structure", False, f"Missing fields in item: {first_cat}")
        else:
            log_test("GET /api/admin/overview - byCategory is array", False, f"byCategory type: {type(data.get('byCategory'))}")
        
        # Check revenueDaily is array
        if 'revenueDaily' in data and isinstance(data['revenueDaily'], list):
            log_test("GET /api/admin/overview - revenueDaily is array", True)
        else:
            log_test("GET /api/admin/overview - revenueDaily is array", False)
    else:
        log_test("GET /api/admin/overview - response structure", False, f"Status {resp.status_code}")
except Exception as e:
    log_test("GET /api/admin/overview - response structure", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 5: GET /api/admin/applications → 200 with applications array
# ============================================================================
print("\n📋 TEST 5: GET /api/admin/applications")
try:
    resp = requests.get(f"{API_BASE}/admin/applications", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        if 'applications' in data and isinstance(data['applications'], list):
            log_test("GET /api/admin/applications → 200 with array", True, f"Found {len(data['applications'])} applications")
        else:
            log_test("GET /api/admin/applications → 200 with array", False, f"Missing or invalid applications field")
    else:
        log_test("GET /api/admin/applications", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/applications", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 6: PATCH /api/admin/applications/:id
# ============================================================================
print("\n📋 TEST 6: PATCH /api/admin/applications/:id")

# First create an application
test_app_id = None
try:
    payload = {
        "name": "Admin Test Applicant",
        "email": "admintest@example.com",
        "category": "Founder (Technical Co-founder Needed)",
        "categoryId": "founder-tech",
        "pitch": "Testing admin approval flow"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        test_app_id = data.get('id')
        log_test("PATCH /api/admin/applications/:id - create test app", True, f"App ID: {test_app_id}")
    else:
        log_test("PATCH /api/admin/applications/:id - create test app", False, f"Status {resp.status_code}")
except Exception as e:
    log_test("PATCH /api/admin/applications/:id - create test app", False, f"Exception: {str(e)}")

# Now patch it
if test_app_id:
    try:
        patch_payload = {
            "status": "approved",
            "adminNotes": "Great pitch"
        }
        resp = requests.patch(f"{API_BASE}/admin/applications/{test_app_id}", json=patch_payload, cookies=admin_cookies, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            
            # Check status updated
            if data.get('status') == 'approved':
                log_test("PATCH /api/admin/applications/:id - status updated", True)
            else:
                log_test("PATCH /api/admin/applications/:id - status updated", False, f"Status: {data.get('status')}")
            
            # Check adminNotes present
            if 'adminNotes' in data and data['adminNotes'] == 'Great pitch':
                log_test("PATCH /api/admin/applications/:id - adminNotes present", True)
            else:
                log_test("PATCH /api/admin/applications/:id - adminNotes present", False, f"adminNotes: {data.get('adminNotes')}")
            
            # Verify updatedBy in Mongo
            app_doc = db.applications.find_one({"id": test_app_id})
            if app_doc and app_doc.get('updatedBy') == admin_email:
                log_test("PATCH /api/admin/applications/:id - updatedBy in DB", True, f"updatedBy: {app_doc.get('updatedBy')}")
            else:
                log_test("PATCH /api/admin/applications/:id - updatedBy in DB", False, f"updatedBy: {app_doc.get('updatedBy') if app_doc else 'not found'}")
        else:
            log_test("PATCH /api/admin/applications/:id", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("PATCH /api/admin/applications/:id", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 7: GET /api/admin/pricing → 200 with 8 items and config
# ============================================================================
print("\n📋 TEST 7: GET /api/admin/pricing")
try:
    resp = requests.get(f"{API_BASE}/admin/pricing", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check structure
        if 'pricing' in data and 'config' in data:
            log_test("GET /api/admin/pricing - structure", True)
            
            # Check 8 items (including inactive)
            pricing = data['pricing']
            if len(pricing) == 8:
                log_test("GET /api/admin/pricing - 8 items", True)
            else:
                log_test("GET /api/admin/pricing - 8 items", False, f"Expected 8, got {len(pricing)}")
        else:
            log_test("GET /api/admin/pricing - structure", False, f"Missing keys. Got: {list(data.keys())}")
    else:
        log_test("GET /api/admin/pricing", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/pricing", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 8: PATCH /api/admin/config
# ============================================================================
print("\n📋 TEST 8: PATCH /api/admin/config")

# Get current config first
original_gst = 18
try:
    resp = requests.get(f"{API_BASE}/admin/pricing", cookies=admin_cookies, timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        original_gst = data.get('config', {}).get('gstPercent', 18)
except:
    pass

try:
    patch_payload = {
        "gstPercent": 12,
        "earlyBirdEnabled": True,
        "earlyBirdDiscountPercent": 15,
        "studentDiscountPercent": 25
    }
    resp = requests.patch(f"{API_BASE}/admin/config", json=patch_payload, cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check all fields updated
        checks = [
            ('gstPercent', 12),
            ('earlyBirdEnabled', True),
            ('earlyBirdDiscountPercent', 15),
            ('studentDiscountPercent', 25)
        ]
        
        all_correct = True
        for field, expected in checks:
            if data.get(field) != expected:
                log_test(f"PATCH /api/admin/config - {field}", False, f"Expected {expected}, got {data.get(field)}")
                all_correct = False
        
        if all_correct:
            log_test("PATCH /api/admin/config - all fields updated", True)
        
        # Reset gstPercent back to original
        reset_resp = requests.patch(f"{API_BASE}/admin/config", json={"gstPercent": original_gst}, cookies=admin_cookies, timeout=10)
        if reset_resp.status_code == 200:
            log_test("PATCH /api/admin/config - reset gstPercent", True, f"Reset to {original_gst}")
        else:
            log_test("PATCH /api/admin/config - reset gstPercent", False, f"Failed to reset")
    else:
        log_test("PATCH /api/admin/config", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("PATCH /api/admin/config", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 9: GET /api/admin/users → 200 (must NOT include sessionToken)
# ============================================================================
print("\n📋 TEST 9: GET /api/admin/users")
try:
    resp = requests.get(f"{API_BASE}/admin/users", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        if 'users' in data and isinstance(data['users'], list):
            log_test("GET /api/admin/users → 200 with array", True, f"Found {len(data['users'])} users")
            
            # Check that sessionToken is NOT included
            if len(data['users']) > 0:
                first_user = data['users'][0]
                if 'sessionToken' in first_user:
                    log_test("GET /api/admin/users - no sessionToken", False, "sessionToken field present (should be excluded)")
                else:
                    log_test("GET /api/admin/users - no sessionToken", True)
        else:
            log_test("GET /api/admin/users → 200 with array", False, f"Missing or invalid users field")
    else:
        log_test("GET /api/admin/users", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/users", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 10: PATCH /api/admin/users/:id - role change
# ============================================================================
print("\n📋 TEST 10: PATCH /api/admin/users/:id - role change")
try:
    # Change admin to interviewer
    patch_payload = {"role": "interviewer"}
    resp = requests.patch(f"{API_BASE}/admin/users/{admin_user_id}", json=patch_payload, cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        log_test("PATCH /api/admin/users/:id - set role interviewer", True)
        
        # Verify in DB
        user_doc = db.users.find_one({"id": admin_user_id})
        if user_doc and user_doc.get('role') == 'interviewer':
            log_test("PATCH /api/admin/users/:id - role in DB", True, f"Role: {user_doc.get('role')}")
        else:
            log_test("PATCH /api/admin/users/:id - role in DB", False, f"Role: {user_doc.get('role') if user_doc else 'not found'}")
        
        # Set back to admin
        reset_resp = requests.patch(f"{API_BASE}/admin/users/{admin_user_id}", json={"role": "admin"}, cookies=admin_cookies, timeout=10)
        if reset_resp.status_code == 200:
            log_test("PATCH /api/admin/users/:id - reset to admin", True)
        else:
            log_test("PATCH /api/admin/users/:id - reset to admin", False, f"Status {reset_resp.status_code}")
    else:
        log_test("PATCH /api/admin/users/:id - role change", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("PATCH /api/admin/users/:id - role change", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 11: PATCH /api/admin/users/:id - banned flag
# ============================================================================
print("\n📋 TEST 11: PATCH /api/admin/users/:id - banned flag")
try:
    # Set banned to true
    patch_payload = {"banned": True}
    resp = requests.patch(f"{API_BASE}/admin/users/{non_admin_user_id}", json=patch_payload, cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        log_test("PATCH /api/admin/users/:id - set banned true", True)
        
        # Verify in DB
        user_doc = db.users.find_one({"id": non_admin_user_id})
        if user_doc and user_doc.get('banned') == True:
            log_test("PATCH /api/admin/users/:id - banned in DB", True, f"Banned: {user_doc.get('banned')}")
        else:
            log_test("PATCH /api/admin/users/:id - banned in DB", False, f"Banned: {user_doc.get('banned') if user_doc else 'not found'}")
        
        # Set back to false
        reset_resp = requests.patch(f"{API_BASE}/admin/users/{non_admin_user_id}", json={"banned": False}, cookies=admin_cookies, timeout=10)
        if reset_resp.status_code == 200:
            log_test("PATCH /api/admin/users/:id - reset banned false", True)
        else:
            log_test("PATCH /api/admin/users/:id - reset banned false", False, f"Status {reset_resp.status_code}")
    else:
        log_test("PATCH /api/admin/users/:id - banned flag", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("PATCH /api/admin/users/:id - banned flag", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 12: GET /api/admin/payments → 200
# ============================================================================
print("\n📋 TEST 12: GET /api/admin/payments")
try:
    resp = requests.get(f"{API_BASE}/admin/payments", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        if 'payments' in data and isinstance(data['payments'], list):
            log_test("GET /api/admin/payments → 200 with array", True, f"Found {len(data['payments'])} payments")
        else:
            log_test("GET /api/admin/payments → 200 with array", False, f"Missing or invalid payments field")
    else:
        log_test("GET /api/admin/payments", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/payments", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 13: GET /api/admin/tickets → 200
# ============================================================================
print("\n📋 TEST 13: GET /api/admin/tickets")
try:
    resp = requests.get(f"{API_BASE}/admin/tickets", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        if 'tickets' in data and isinstance(data['tickets'], list):
            log_test("GET /api/admin/tickets → 200 with array", True, f"Found {len(data['tickets'])} tickets")
        else:
            log_test("GET /api/admin/tickets → 200 with array", False, f"Missing or invalid tickets field")
    else:
        log_test("GET /api/admin/tickets", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/tickets", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 14: PATCH /api/admin/tickets/:id - checkedIn
# ============================================================================
print("\n📋 TEST 14: PATCH /api/admin/tickets/:id - checkedIn")

# Create a ticket for testing by inserting directly into DB
test_ticket_id = str(uuid4())
test_ticket_code = "FM-TKT-TEST01"
test_ticket_app_id = str(uuid4())

try:
    # Insert test ticket
    db.tickets.insert_one({
        "_id": test_ticket_id,
        "id": test_ticket_id,
        "ticketCode": test_ticket_code,
        "applicationId": test_ticket_app_id,
        "paymentId": str(uuid4()),
        "userId": admin_user_id,
        "email": admin_email,
        "category": "Community Pass",
        "qrData": json.dumps({"t": test_ticket_code, "a": test_ticket_app_id}),
        "checkedIn": False,
        "createdAt": datetime.utcnow()
    })
    log_test("PATCH /api/admin/tickets/:id - create test ticket", True, f"Ticket ID: {test_ticket_id}")
    
    # Now test PATCH
    patch_payload = {"checkedIn": True}
    resp = requests.patch(f"{API_BASE}/admin/tickets/{test_ticket_id}", json=patch_payload, cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        log_test("PATCH /api/admin/tickets/:id - set checkedIn true", True)
        
        # Verify in DB
        ticket_doc = db.tickets.find_one({"id": test_ticket_id})
        if ticket_doc:
            if ticket_doc.get('checkedIn') == True:
                log_test("PATCH /api/admin/tickets/:id - checkedIn in DB", True)
            else:
                log_test("PATCH /api/admin/tickets/:id - checkedIn in DB", False, f"checkedIn: {ticket_doc.get('checkedIn')}")
            
            if 'checkedInAt' in ticket_doc:
                log_test("PATCH /api/admin/tickets/:id - checkedInAt set", True)
            else:
                log_test("PATCH /api/admin/tickets/:id - checkedInAt set", False, "checkedInAt not set")
        else:
            log_test("PATCH /api/admin/tickets/:id - verify in DB", False, "Ticket not found in DB")
    else:
        log_test("PATCH /api/admin/tickets/:id", False, f"Status {resp.status_code}: {resp.text[:200]}")
    
    # Cleanup test ticket
    db.tickets.delete_one({"_id": test_ticket_id})
    
except Exception as e:
    log_test("PATCH /api/admin/tickets/:id", False, f"Exception: {str(e)}")
    # Cleanup on error
    try:
        db.tickets.delete_one({"_id": test_ticket_id})
    except:
        pass

# ============================================================================
# TEST 15: GET /api/admin/waitlist → 200
# ============================================================================
print("\n📋 TEST 15: GET /api/admin/waitlist")
try:
    resp = requests.get(f"{API_BASE}/admin/waitlist", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        if 'waitlist' in data and isinstance(data['waitlist'], list):
            log_test("GET /api/admin/waitlist → 200 with array", True, f"Found {len(data['waitlist'])} waitlist entries")
        else:
            log_test("GET /api/admin/waitlist → 200 with array", False, f"Missing or invalid waitlist field")
    else:
        log_test("GET /api/admin/waitlist", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/admin/waitlist", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 16: Auto-promote on login - GET /api/auth/me with admin cookie
# ============================================================================
print("\n📋 TEST 16: Auto-promote on login - GET /api/auth/me")
try:
    resp = requests.get(f"{API_BASE}/auth/me", cookies=admin_cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check role is admin
        if data.get('role') == 'admin':
            log_test("GET /api/auth/me - role='admin'", True)
        else:
            log_test("GET /api/auth/me - role='admin'", False, f"Role: {data.get('role')}")
        
        # Check isAdmin is true
        if data.get('isAdmin') == True:
            log_test("GET /api/auth/me - isAdmin=true", True)
        else:
            log_test("GET /api/auth/me - isAdmin=true", False, f"isAdmin: {data.get('isAdmin')}")
    else:
        log_test("GET /api/auth/me - admin cookie", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/auth/me - admin cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 17: Non-admin cannot escalate - PATCH /api/admin/users with non-admin cookie
# ============================================================================
print("\n📋 TEST 17: Non-admin cannot escalate")
try:
    non_admin_cookies = {"fm_session": non_admin_session_token}
    patch_payload = {"role": "admin"}
    resp = requests.patch(f"{API_BASE}/admin/users/{non_admin_user_id}", json=patch_payload, cookies=non_admin_cookies, timeout=10)
    
    if resp.status_code == 403:
        log_test("PATCH /api/admin/users - non-admin cookie → 403", True)
    else:
        log_test("PATCH /api/admin/users - non-admin cookie → 403", False, f"Expected 403, got {resp.status_code}")
except Exception as e:
    log_test("PATCH /api/admin/users - non-admin cookie", False, f"Exception: {str(e)}")

# ============================================================================
# CLEANUP: Delete test data
# ============================================================================
print("\n📋 CLEANUP: Delete test data")

try:
    # Delete test users
    db.users.delete_one({"_id": admin_user_id})
    db.users.delete_one({"_id": non_admin_user_id})
    log_test("Cleanup - delete test users", True)
    
    # Delete test application
    if test_app_id:
        db.applications.delete_one({"id": test_app_id})
        log_test("Cleanup - delete test application", True)
except Exception as e:
    log_test("Cleanup", False, f"Exception: {str(e)}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("📊 TEST SUMMARY")
print("=" * 80)
print(f"Total Tests: {test_results['total']}")
print(f"✅ Passed: {len(test_results['passed'])}")
print(f"❌ Failed: {len(test_results['failed'])}")

if test_results['failed']:
    print("\n❌ Failed Tests:")
    for test in test_results['failed']:
        print(f"   - {test}")

print("\n" + "=" * 80)

# Close MongoDB connection
mongo_client.close()

# Exit with appropriate code
exit(0 if len(test_results['failed']) == 0 else 1)
