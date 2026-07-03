#!/usr/bin/env python3
"""
FounderMatch Backend API Test Suite
Tests all backend endpoints as per test_result.md
"""
import requests
import json
import os
from pymongo import MongoClient
from uuid import uuid4

# Load environment variables
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://founder-connect-83.preview.emergentagent.com')
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'foundermatch')

API_BASE = f"{BASE_URL}/api"

# MongoDB client
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]

print(f"🧪 FounderMatch Backend API Tests")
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
# TEST 1: GET /api/pricing
# ============================================================================
print("\n📋 TEST 1: GET /api/pricing")
try:
    resp = requests.get(f"{API_BASE}/pricing", timeout=10)
    if resp.status_code == 200:
        data = resp.json()
        
        # Check structure
        has_pricing = "pricing" in data
        has_config = "config" in data
        
        if not has_pricing or not has_config:
            log_test("GET /api/pricing - structure", False, f"Missing keys. Got: {list(data.keys())}")
        else:
            pricing = data["pricing"]
            config = data["config"]
            
            # Check 8 items
            if len(pricing) != 8:
                log_test("GET /api/pricing - 8 items", False, f"Expected 8, got {len(pricing)}")
            else:
                log_test("GET /api/pricing - 8 items", True)
            
            # Check categoryIds
            expected_cats = ['founder-tech', 'founder-biz', 'tech-cofounder', 'design-cofounder', 'student', 'community', 'investor', 'sponsor']
            actual_cats = [p.get('categoryId') for p in pricing]
            if set(actual_cats) == set(expected_cats):
                log_test("GET /api/pricing - categoryIds", True)
            else:
                log_test("GET /api/pricing - categoryIds", False, f"Expected {expected_cats}, got {actual_cats}")
            
            # Check prices
            price_map = {p['categoryId']: p['price'] for p in pricing}
            expected_prices = {
                'founder-tech': 2999,
                'founder-biz': 2499,
                'tech-cofounder': 999,
                'design-cofounder': 999,
                'student': 499,
                'community': 299
            }
            
            price_errors = []
            for cat, expected_price in expected_prices.items():
                if price_map.get(cat) != expected_price:
                    price_errors.append(f"{cat}: expected {expected_price}, got {price_map.get(cat)}")
            
            if price_errors:
                log_test("GET /api/pricing - prices", False, "; ".join(price_errors))
            else:
                log_test("GET /api/pricing - prices", True)
            
            # Check GST
            if config.get('gstPercent') == 18:
                log_test("GET /api/pricing - GST 18%", True)
            else:
                log_test("GET /api/pricing - GST 18%", False, f"Expected 18, got {config.get('gstPercent')}")
            
            # Save a pricing ID for PUT test
            test_pricing_id = pricing[0]['id']
            original_price = pricing[0]['price']
    else:
        log_test("GET /api/pricing", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/pricing", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 2: PUT /api/pricing/:id
# ============================================================================
print("\n📋 TEST 2: PUT /api/pricing/:id")
try:
    # Get pricing first
    resp = requests.get(f"{API_BASE}/pricing", timeout=10)
    if resp.status_code == 200:
        pricing = resp.json()["pricing"]
        test_item = pricing[0]
        test_id = test_item['id']
        original_price = test_item['price']
        
        # Update price
        new_price = 3499
        resp = requests.put(f"{API_BASE}/pricing/{test_id}", json={"price": new_price}, timeout=10)
        
        if resp.status_code == 200:
            updated = resp.json()
            if updated.get('price') == new_price:
                log_test("PUT /api/pricing/:id - update", True, f"Price updated to {new_price}")
                
                # Reset back
                resp = requests.put(f"{API_BASE}/pricing/{test_id}", json={"price": original_price}, timeout=10)
                if resp.status_code == 200:
                    log_test("PUT /api/pricing/:id - reset", True, f"Price reset to {original_price}")
                else:
                    log_test("PUT /api/pricing/:id - reset", False, f"Failed to reset: {resp.status_code}")
            else:
                log_test("PUT /api/pricing/:id - update", False, f"Expected price {new_price}, got {updated.get('price')}")
        else:
            log_test("PUT /api/pricing/:id", False, f"Status {resp.status_code}: {resp.text[:200]}")
    else:
        log_test("PUT /api/pricing/:id", False, "Could not get pricing data")
except Exception as e:
    log_test("PUT /api/pricing/:id", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 3: POST /api/ai/match
# ============================================================================
print("\n📋 TEST 3: POST /api/ai/match")

# Test with valid data
try:
    payload = {
        "role": "Founder (Technical Co-founder Needed)",
        "context": "Building AI agent for legal contracts",
        "location": "Delhi",
        "stage": "Pre-seed"
    }
    resp = requests.post(f"{API_BASE}/ai/match", json=payload, timeout=30)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check structure
        if "matches" not in data or "summary" not in data:
            log_test("POST /api/ai/match - structure", False, f"Missing keys. Got: {list(data.keys())}")
        else:
            matches = data["matches"]
            
            # Check 3 matches
            if len(matches) != 3:
                log_test("POST /api/ai/match - 3 matches", False, f"Expected 3, got {len(matches)}")
            else:
                log_test("POST /api/ai/match - 3 matches", True)
            
            # Check match structure
            required_fields = ['name', 'role', 'compatibility', 'tags', 'whyMatch']
            match_valid = True
            for i, match in enumerate(matches):
                for field in required_fields:
                    if field not in match:
                        log_test(f"POST /api/ai/match - match {i+1} structure", False, f"Missing field: {field}")
                        match_valid = False
                        break
                if not match_valid:
                    break
            
            if match_valid:
                log_test("POST /api/ai/match - match structure", True)
    else:
        log_test("POST /api/ai/match - valid data", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/ai/match - valid data", False, f"Exception: {str(e)}")

# Test with missing role
try:
    payload = {"context": "Building something"}
    resp = requests.post(f"{API_BASE}/ai/match", json=payload, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/ai/match - missing role → 400", True)
    else:
        log_test("POST /api/ai/match - missing role → 400", False, f"Expected 400, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/ai/match - missing role", False, f"Exception: {str(e)}")

# Test with missing context
try:
    payload = {"role": "Founder"}
    resp = requests.post(f"{API_BASE}/ai/match", json=payload, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/ai/match - missing context → 400", True)
    else:
        log_test("POST /api/ai/match - missing context → 400", False, f"Expected 400, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/ai/match - missing context", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 4: POST /api/applications
# ============================================================================
print("\n📋 TEST 4: POST /api/applications")

# Test with missing name
try:
    payload = {"email": "test@example.com", "category": "Founder"}
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/applications - missing name → 400", True)
    else:
        log_test("POST /api/applications - missing name → 400", False, f"Expected 400, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/applications - missing name", False, f"Exception: {str(e)}")

# Test with valid data
test_app_id = None
try:
    payload = {
        "name": "Rajesh Kumar",
        "email": "rajesh.kumar@techstartup.in",
        "category": "Founder (Technical Co-founder Needed)",
        "categoryId": "founder-tech",
        "location": "Bangalore",
        "linkedin": "https://linkedin.com/in/rajeshkumar",
        "pitch": "Building next-gen fintech platform"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        
        # Check applicationCode format
        app_code = data.get('applicationCode')
        if app_code and app_code.startswith('FM-') and len(app_code) == 9:
            log_test("POST /api/applications - applicationCode format", True, f"Code: {app_code}")
        else:
            log_test("POST /api/applications - applicationCode format", False, f"Invalid format: {app_code}")
        
        # Save ID for next test
        test_app_id = data.get('id')
        if test_app_id:
            log_test("POST /api/applications - returns id", True)
        else:
            log_test("POST /api/applications - returns id", False, "No id in response")
    else:
        log_test("POST /api/applications - valid data", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/applications - valid data", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 5: GET /api/applications/:id
# ============================================================================
print("\n📋 TEST 5: GET /api/applications/:id")

# Test with valid ID
if test_app_id:
    try:
        resp = requests.get(f"{API_BASE}/applications/{test_app_id}", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('id') == test_app_id:
                log_test("GET /api/applications/:id - valid ID", True)
            else:
                log_test("GET /api/applications/:id - valid ID", False, f"ID mismatch: {data.get('id')} != {test_app_id}")
        else:
            log_test("GET /api/applications/:id - valid ID", False, f"Status {resp.status_code}")
    except Exception as e:
        log_test("GET /api/applications/:id - valid ID", False, f"Exception: {str(e)}")
else:
    log_test("GET /api/applications/:id - valid ID", False, "No test app ID available")

# Test with unknown ID
try:
    unknown_id = str(uuid4())
    resp = requests.get(f"{API_BASE}/applications/{unknown_id}", timeout=10)
    
    if resp.status_code == 404:
        log_test("GET /api/applications/:id - unknown ID → 404", True)
    else:
        log_test("GET /api/applications/:id - unknown ID → 404", False, f"Expected 404, got {resp.status_code}")
except Exception as e:
    log_test("GET /api/applications/:id - unknown ID", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 6: POST /api/auth/session
# ============================================================================
print("\n📋 TEST 6: POST /api/auth/session")

# Test with missing session_id
try:
    resp = requests.post(f"{API_BASE}/auth/session", json={}, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/auth/session - missing session_id → 400", True)
    else:
        log_test("POST /api/auth/session - missing session_id → 400", False, f"Expected 400, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/auth/session - missing session_id", False, f"Exception: {str(e)}")

# Test with invalid session_id
try:
    resp = requests.post(f"{API_BASE}/auth/session", json={"session_id": "xxxxxxx"}, timeout=10)
    
    if resp.status_code == 401:
        log_test("POST /api/auth/session - invalid session_id → 401", True)
    else:
        log_test("POST /api/auth/session - invalid session_id → 401", False, f"Expected 401, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/auth/session - invalid session_id", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 7: GET /api/auth/me without cookie
# ============================================================================
print("\n📋 TEST 7: GET /api/auth/me without cookie")
try:
    resp = requests.get(f"{API_BASE}/auth/me", timeout=10)
    
    if resp.status_code == 401:
        log_test("GET /api/auth/me - no cookie → 401", True)
    else:
        log_test("GET /api/auth/me - no cookie → 401", False, f"Expected 401, got {resp.status_code}")
except Exception as e:
    log_test("GET /api/auth/me - no cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 8: POST /api/auth/logout
# ============================================================================
print("\n📋 TEST 8: POST /api/auth/logout")
try:
    resp = requests.post(f"{API_BASE}/auth/logout", timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        if data.get('ok') == True:
            log_test("POST /api/auth/logout → 200 {ok:true}", True)
        else:
            log_test("POST /api/auth/logout", False, f"Expected {{ok:true}}, got {data}")
    else:
        log_test("POST /api/auth/logout", False, f"Expected 200, got {resp.status_code}")
except Exception as e:
    log_test("POST /api/auth/logout", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 9: GET /api/applications/mine without cookie
# ============================================================================
print("\n📋 TEST 9: GET /api/applications/mine without cookie")
try:
    resp = requests.get(f"{API_BASE}/applications/mine", timeout=10)
    
    if resp.status_code == 401:
        log_test("GET /api/applications/mine - no cookie → 401", True)
    else:
        log_test("GET /api/applications/mine - no cookie → 401", False, f"Expected 401, got {resp.status_code}")
except Exception as e:
    log_test("GET /api/applications/mine - no cookie", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 10: Auth cookie test (advanced)
# ============================================================================
print("\n📋 TEST 10: Auth cookie test (insert test user)")

test_user_id = str(uuid4())
test_session_token = "TESTTOKEN123"
test_user_email = "test@fm.com"

try:
    # Insert test user
    test_user = {
        "_id": test_user_id,
        "id": test_user_id,
        "email": test_user_email,
        "name": "Test User",
        "picture": "",
        "sessionToken": test_session_token,
        "role": "user",
        "createdAt": None,
        "lastLogin": None
    }
    
    # Clean up any existing test user first
    db.users.delete_many({"email": test_user_email})
    
    # Insert
    db.users.insert_one(test_user)
    log_test("Auth test - insert test user", True, f"User ID: {test_user_id}")
    
    # Test GET /api/auth/me with cookie
    cookies = {"fm_session": test_session_token}
    resp = requests.get(f"{API_BASE}/auth/me", cookies=cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        if data.get('email') == test_user_email:
            log_test("GET /api/auth/me - with cookie → 200", True, f"User: {data.get('name')}")
        else:
            log_test("GET /api/auth/me - with cookie", False, f"Email mismatch: {data.get('email')}")
    else:
        log_test("GET /api/auth/me - with cookie", False, f"Status {resp.status_code}: {resp.text[:200]}")
    
    # Test POST /api/applications with cookie
    payload = {
        "name": "Priya Sharma",
        "email": "priya.sharma@startup.in",
        "category": "Founder",
        "categoryId": "founder-biz"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, cookies=cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        authed_app_id = data.get('id')
        log_test("POST /api/applications - with cookie → 200", True, f"App ID: {authed_app_id}")
        
        # Verify userId is set
        app_doc = db.applications.find_one({"id": authed_app_id})
        if app_doc and app_doc.get('userId') == test_user_id:
            log_test("POST /api/applications - userId stamped", True)
        else:
            log_test("POST /api/applications - userId stamped", False, f"userId: {app_doc.get('userId') if app_doc else 'not found'}")
    else:
        log_test("POST /api/applications - with cookie", False, f"Status {resp.status_code}")
    
    # Test GET /api/applications/mine with cookie
    resp = requests.get(f"{API_BASE}/applications/mine", cookies=cookies, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        apps = data.get('applications', [])
        if len(apps) >= 1:
            log_test("GET /api/applications/mine - with cookie → 200", True, f"Found {len(apps)} application(s)")
        else:
            log_test("GET /api/applications/mine - with cookie", False, "No applications returned")
    else:
        log_test("GET /api/applications/mine - with cookie", False, f"Status {resp.status_code}")
    
    # Test POST /api/auth/logout
    resp = requests.post(f"{API_BASE}/auth/logout", cookies=cookies, timeout=10)
    if resp.status_code == 200:
        log_test("POST /api/auth/logout - with cookie → 200", True)
    else:
        log_test("POST /api/auth/logout - with cookie", False, f"Status {resp.status_code}")
    
    # Cleanup
    db.users.delete_one({"_id": test_user_id})
    db.applications.delete_many({"userId": test_user_id})
    log_test("Auth test - cleanup", True, "Test user and applications deleted")
    
except Exception as e:
    log_test("Auth cookie test", False, f"Exception: {str(e)}")
    # Cleanup on error
    try:
        db.users.delete_many({"email": test_user_email})
        db.applications.delete_many({"userId": test_user_id})
    except:
        pass

# ============================================================================
# TEST 11: POST /api/waitlist
# ============================================================================
print("\n📋 TEST 11: POST /api/waitlist")

test_waitlist_email = "test@fm.com"

try:
    # First insert
    resp = requests.post(f"{API_BASE}/waitlist", json={"email": test_waitlist_email}, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        if data.get('ok') == True:
            log_test("POST /api/waitlist - first insert → 200", True)
        else:
            log_test("POST /api/waitlist - first insert", False, f"Expected {{ok:true}}, got {data}")
    else:
        log_test("POST /api/waitlist - first insert", False, f"Status {resp.status_code}")
    
    # Repeat (upsert)
    resp = requests.post(f"{API_BASE}/waitlist", json={"email": test_waitlist_email}, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        if data.get('ok') == True:
            log_test("POST /api/waitlist - repeat (upsert) → 200", True)
        else:
            log_test("POST /api/waitlist - repeat", False, f"Expected {{ok:true}}, got {data}")
    else:
        log_test("POST /api/waitlist - repeat", False, f"Status {resp.status_code}")
    
    # Cleanup
    db.waitlist.delete_many({"email": test_waitlist_email})
    
except Exception as e:
    log_test("POST /api/waitlist", False, f"Exception: {str(e)}")
    try:
        db.waitlist.delete_many({"email": test_waitlist_email})
    except:
        pass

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
