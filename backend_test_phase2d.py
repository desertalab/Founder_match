#!/usr/bin/env python3
"""
Phase 2d Backend Testing - FounderMatch
Tests: Discover, Match Requests, Messaging, Live Attendance
"""

import requests
import json
from pymongo import MongoClient
from datetime import datetime

# Base URL from .env
BASE_URL = "https://founder-connect-83.preview.emergentagent.com/api"

# MongoDB connection
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "foundermatch"

def setup_test_data():
    """Setup test users and applications"""
    print("\n=== SETUP: Inserting test data ===")
    
    c = MongoClient(MONGO_URL)
    db = c[DB_NAME]
    
    # Clean existing test data
    db.match_requests.delete_many({
        "$or": [
            {"fromEmail": "kabir@desertalab.com"},
            {"toEmail": "kabir@desertalab.com"},
            {"fromEmail": "jane@fm.dev"},
            {"toEmail": "jane@fm.dev"}
        ]
    })
    db.messages.delete_many({
        "$or": [
            {"fromEmail": "kabir@desertalab.com"},
            {"toEmail": "kabir@desertalab.com"},
            {"fromEmail": "jane@fm.dev"},
            {"toEmail": "jane@fm.dev"}
        ]
    })
    
    # Delete existing users and applications
    db.users.delete_one({"email": "kabir@desertalab.com"})
    db.users.delete_one({"email": "jane@fm.dev"})
    db.applications.delete_one({"id": "app-jane"})
    db.applications.delete_one({"id": "app-kabir"})
    
    # Admin user (Kabir)
    db.users.insert_one({
        "_id": "u-kabir",
        "id": "u-kabir",
        "email": "kabir@desertalab.com",
        "name": "Kabir Bishnoi",
        "picture": "",
        "sessionToken": "KABIR_TOK",
        "role": "admin",
        "createdAt": datetime.utcnow(),
        "lastLogin": datetime.utcnow()
    })
    print("✓ Created admin user: kabir@desertalab.com")
    
    # Regular user (Jane)
    db.users.insert_one({
        "_id": "u-jane",
        "id": "u-jane",
        "email": "jane@fm.dev",
        "name": "Jane Discover",
        "picture": "",
        "sessionToken": "JANE_TOK",
        "role": "user",
        "createdAt": datetime.utcnow(),
        "lastLogin": datetime.utcnow()
    })
    print("✓ Created regular user: jane@fm.dev")
    
    # Jane's approved application
    db.applications.insert_one({
        "_id": "app-jane",
        "id": "app-jane",
        "name": "Jane Discover",
        "email": "jane@fm.dev",
        "userId": "u-jane",
        "category": "Technical Co-founder Pass",
        "categoryId": "tech-cofounder",
        "status": "approved",
        "stage": "Pre-seed",
        "location": "Bengaluru",
        "pitch": "Founding engineer, ex-Stripe",
        "linkedin": "https://linkedin.com/in/jane",
        "github": "https://github.com/jane",
        "applicationCode": "FM-JANE01",
        "createdAt": datetime.utcnow()
    })
    print("✓ Created Jane's approved application")
    
    # Kabir's own paid application (so he's also discoverable)
    db.applications.insert_one({
        "_id": "app-kabir",
        "id": "app-kabir",
        "name": "Kabir Bishnoi",
        "email": "kabir@desertalab.com",
        "userId": "u-kabir",
        "category": "Founder Pass - Looking for Technical Co-founder",
        "categoryId": "founder-tech",
        "status": "approved",
        "stage": "Pre-seed",
        "location": "Bengaluru",
        "pitch": "Building healthcare AI",
        "linkedin": "https://linkedin.com/in/kabir",
        "github": "",
        "applicationCode": "FM-KABIR1",
        "createdAt": datetime.utcnow()
    })
    print("✓ Created Kabir's approved application")
    
    c.close()
    print("✓ Setup complete\n")

def cleanup_test_data():
    """Cleanup test data"""
    print("\n=== CLEANUP: Removing test data ===")
    
    c = MongoClient(MONGO_URL)
    db = c[DB_NAME]
    
    # Clean match requests
    result = db.match_requests.delete_many({
        "$or": [
            {"fromEmail": "kabir@desertalab.com"},
            {"toEmail": "kabir@desertalab.com"},
            {"fromEmail": "jane@fm.dev"},
            {"toEmail": "jane@fm.dev"}
        ]
    })
    print(f"✓ Deleted {result.deleted_count} match requests")
    
    # Clean messages
    result = db.messages.delete_many({
        "$or": [
            {"fromEmail": "kabir@desertalab.com"},
            {"toEmail": "kabir@desertalab.com"},
            {"fromEmail": "jane@fm.dev"},
            {"toEmail": "jane@fm.dev"}
        ]
    })
    print(f"✓ Deleted {result.deleted_count} messages")
    
    c.close()
    print("✓ Cleanup complete\n")

def test_discover():
    """Test GET /api/discover endpoint"""
    print("\n=== TEST 1: GET /api/discover ===")
    
    # Test 1a: Without cookie → 401
    print("\n1a. Without cookie → 401")
    try:
        r = requests.get(f"{BASE_URL}/discover")
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"
        print(f"✅ PASS: Returns 401 without cookie")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 1b: With Kabir's cookie → 200 with people array
    print("\n1b. With Kabir's cookie → 200 with people array")
    try:
        r = requests.get(f"{BASE_URL}/discover", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "people" in data, "Missing 'people' field"
        assert isinstance(data["people"], list), "'people' should be an array"
        
        # Verify Jane is present
        jane_found = False
        kabir_found = False
        for person in data["people"]:
            if person["email"] == "jane@fm.dev":
                jane_found = True
                # Verify required fields
                assert "applicationId" in person, "Missing applicationId"
                assert "applicationCode" in person, "Missing applicationCode"
                assert "name" in person, "Missing name"
                assert "email" in person, "Missing email"
                assert "category" in person, "Missing category"
                assert "categoryId" in person, "Missing categoryId"
                assert "location" in person, "Missing location"
                assert "stage" in person, "Missing stage"
                assert "pitch" in person, "Missing pitch"
                assert "linkedin" in person, "Missing linkedin"
                assert "github" in person, "Missing github"
                print(f"   ✓ Jane found with all required fields")
            if person["email"] == "kabir@desertalab.com":
                kabir_found = True
        
        assert jane_found, "Jane not found in discover list"
        assert not kabir_found, "Kabir should not see himself in discover list"
        print(f"✅ PASS: Returns 200 with people array. Jane present, Kabir excluded (self)")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 1c: With ?category=tech-cofounder → only Jane returned
    print("\n1c. With ?category=tech-cofounder → only Jane returned")
    try:
        r = requests.get(f"{BASE_URL}/discover?category=tech-cofounder", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "people" in data, "Missing 'people' field"
        
        # Should only have Jane (tech-cofounder category)
        jane_found = False
        kabir_found = False
        for person in data["people"]:
            if person["email"] == "jane@fm.dev":
                jane_found = True
                assert person["categoryId"] == "tech-cofounder", "Jane should have tech-cofounder categoryId"
            if person["email"] == "kabir@desertalab.com":
                kabir_found = True
        
        assert jane_found, "Jane not found with category filter"
        assert not kabir_found, "Kabir (founder-tech) should not appear in tech-cofounder filter"
        print(f"✅ PASS: Category filter works. Only Jane (tech-cofounder) returned")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 1d: With Jane's cookie → Kabir is present, Jane is not
    print("\n1d. With Jane's cookie → Kabir is present, Jane is not")
    try:
        r = requests.get(f"{BASE_URL}/discover", cookies={"fm_session": "JANE_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "people" in data, "Missing 'people' field"
        
        jane_found = False
        kabir_found = False
        for person in data["people"]:
            if person["email"] == "jane@fm.dev":
                jane_found = True
            if person["email"] == "kabir@desertalab.com":
                kabir_found = True
        
        assert kabir_found, "Kabir not found in Jane's discover list"
        assert not jane_found, "Jane should not see herself in discover list"
        print(f"✅ PASS: Kabir present, Jane excluded (self)")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def test_match_request():
    """Test POST /api/matches/request endpoint"""
    print("\n=== TEST 2: POST /api/matches/request ===")
    
    # Test 2a: Without cookie → 401
    print("\n2a. Without cookie → 401")
    try:
        r = requests.post(f"{BASE_URL}/matches/request", json={"toApplicationId": "app-jane"})
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"
        print(f"✅ PASS: Returns 401 without cookie")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 2b: Missing toApplicationId → 400
    print("\n2b. Missing toApplicationId → 400")
    try:
        r = requests.post(f"{BASE_URL}/matches/request", json={}, cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 400, f"Expected 400, got {r.status_code}"
        print(f"✅ PASS: Returns 400 for missing toApplicationId")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 2c: Unknown toApplicationId → 404
    print("\n2c. Unknown toApplicationId → 404")
    try:
        r = requests.post(f"{BASE_URL}/matches/request", json={"toApplicationId": "app-unknown"}, cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 404, f"Expected 404, got {r.status_code}"
        print(f"✅ PASS: Returns 404 for unknown toApplicationId")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 2d: Kabir → Jane with message → 200
    print("\n2d. Kabir → Jane with message → 200")
    try:
        r = requests.post(
            f"{BASE_URL}/matches/request",
            json={"toApplicationId": "app-jane", "message": "Interested in collaborating!"},
            cookies={"fm_session": "KABIR_TOK"}
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "id" in data, "Missing 'id' field"
        assert "fromEmail" in data, "Missing 'fromEmail' field"
        assert "toEmail" in data, "Missing 'toEmail' field"
        assert "status" in data, "Missing 'status' field"
        assert data["fromEmail"] == "kabir@desertalab.com", f"Expected fromEmail=kabir@desertalab.com, got {data['fromEmail']}"
        assert data["toEmail"] == "jane@fm.dev", f"Expected toEmail=jane@fm.dev, got {data['toEmail']}"
        assert data["status"] == "pending", f"Expected status=pending, got {data['status']}"
        print(f"✅ PASS: Match request created. id={data['id']}, status=pending")
        
        # Store match request ID for later tests
        global match_request_id
        match_request_id = data["id"]
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 2e: Duplicate request (Kabir → Jane again while pending) → 400
    print("\n2e. Duplicate request (Kabir → Jane again while pending) → 400")
    try:
        r = requests.post(
            f"{BASE_URL}/matches/request",
            json={"toApplicationId": "app-jane", "message": "Another request"},
            cookies={"fm_session": "KABIR_TOK"}
        )
        assert r.status_code == 400, f"Expected 400, got {r.status_code}"
        data = r.json()
        assert "error" in data, "Missing 'error' field"
        assert "already requested" in data["error"].lower(), f"Expected 'already requested' error, got {data['error']}"
        print(f"✅ PASS: Returns 400 'already requested' for duplicate")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def test_matches_mine():
    """Test GET /api/matches/mine endpoint"""
    print("\n=== TEST 3: GET /api/matches/mine ===")
    
    # Test 3a: As Kabir → outgoing has 1 (to Jane), incoming has 0
    print("\n3a. As Kabir → outgoing has 1 (to Jane), incoming has 0")
    try:
        r = requests.get(f"{BASE_URL}/matches/mine", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "outgoing" in data, "Missing 'outgoing' field"
        assert "incoming" in data, "Missing 'incoming' field"
        assert isinstance(data["outgoing"], list), "'outgoing' should be an array"
        assert isinstance(data["incoming"], list), "'incoming' should be an array"
        assert len(data["outgoing"]) == 1, f"Expected 1 outgoing request, got {len(data['outgoing'])}"
        assert len(data["incoming"]) == 0, f"Expected 0 incoming requests, got {len(data['incoming'])}"
        assert data["outgoing"][0]["toEmail"] == "jane@fm.dev", "Outgoing request should be to Jane"
        print(f"✅ PASS: Kabir has 1 outgoing (to Jane), 0 incoming")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 3b: As Jane → incoming has 1 (from Kabir), outgoing has 0
    print("\n3b. As Jane → incoming has 1 (from Kabir), outgoing has 0")
    try:
        r = requests.get(f"{BASE_URL}/matches/mine", cookies={"fm_session": "JANE_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "outgoing" in data, "Missing 'outgoing' field"
        assert "incoming" in data, "Missing 'incoming' field"
        assert len(data["incoming"]) == 1, f"Expected 1 incoming request, got {len(data['incoming'])}"
        assert len(data["outgoing"]) == 0, f"Expected 0 outgoing requests, got {len(data['outgoing'])}"
        assert data["incoming"][0]["fromEmail"] == "kabir@desertalab.com", "Incoming request should be from Kabir"
        print(f"✅ PASS: Jane has 1 incoming (from Kabir), 0 outgoing")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def test_match_patch():
    """Test PATCH /api/matches/:id endpoint"""
    print("\n=== TEST 4: PATCH /api/matches/:id ===")
    
    global match_request_id
    
    # Test 4a: Missing/invalid status → 400
    print("\n4a. Missing/invalid status → 400")
    try:
        r = requests.patch(
            f"{BASE_URL}/matches/{match_request_id}",
            json={"status": "invalid"},
            cookies={"fm_session": "JANE_TOK"}
        )
        assert r.status_code == 400, f"Expected 400, got {r.status_code}"
        print(f"✅ PASS: Returns 400 for invalid status")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 4b: Kabir tries to PATCH his own outgoing (he's not the recipient) → 403
    print("\n4b. Kabir tries to PATCH his own outgoing (he's not the recipient) → 403")
    try:
        r = requests.patch(
            f"{BASE_URL}/matches/{match_request_id}",
            json={"status": "accepted"},
            cookies={"fm_session": "KABIR_TOK"}
        )
        assert r.status_code == 403, f"Expected 403, got {r.status_code}"
        print(f"✅ PASS: Returns 403 when sender tries to update")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 4c: Jane PATCHes with status:'accepted' → 200
    print("\n4c. Jane PATCHes with status:'accepted' → 200")
    try:
        r = requests.patch(
            f"{BASE_URL}/matches/{match_request_id}",
            json={"status": "accepted"},
            cookies={"fm_session": "JANE_TOK"}
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "ok" in data or "status" in data, "Missing 'ok' or 'status' field"
        print(f"✅ PASS: Jane accepted the match request")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 4d: Verify status updated in GET /matches/mine
    print("\n4d. Verify status updated in GET /matches/mine")
    try:
        r = requests.get(f"{BASE_URL}/matches/mine", cookies={"fm_session": "JANE_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert len(data["incoming"]) == 1, "Should have 1 incoming request"
        incoming = data["incoming"][0]
        assert incoming["status"] == "accepted", f"Expected status=accepted, got {incoming['status']}"
        assert "decidedAt" in incoming, "Missing 'decidedAt' field"
        print(f"✅ PASS: Status updated to 'accepted', decidedAt present")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def test_messages():
    """Test messaging endpoints"""
    print("\n=== TEST 5: Messages ===")
    
    # Test 5a: POST /messages without cookie → 401
    print("\n5a. POST /messages without cookie → 401")
    try:
        r = requests.post(f"{BASE_URL}/messages", json={"toEmail": "jane@fm.dev", "text": "Hello"})
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"
        print(f"✅ PASS: Returns 401 without cookie")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5b: POST /messages with missing fields → 400
    print("\n5b. POST /messages with missing fields → 400")
    try:
        r = requests.post(f"{BASE_URL}/messages", json={"toEmail": "jane@fm.dev"}, cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 400, f"Expected 400, got {r.status_code}"
        print(f"✅ PASS: Returns 400 for missing text")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5c: Kabir → Jane: POST /messages → 200
    print("\n5c. Kabir → Jane: POST /messages → 200")
    try:
        r = requests.post(
            f"{BASE_URL}/messages",
            json={"toEmail": "jane@fm.dev", "text": "Hey! Interested in your profile."},
            cookies={"fm_session": "KABIR_TOK"}
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "id" in data, "Missing 'id' field"
        assert "threadId" in data, "Missing 'threadId' field"
        assert "sentAt" in data, "Missing 'sentAt' field"
        
        # ThreadId should be sorted alphabetically: jane@fm.dev|kabir@desertalab.com
        expected_thread_id = "jane@fm.dev|kabir@desertalab.com"
        assert data["threadId"] == expected_thread_id, f"Expected threadId={expected_thread_id}, got {data['threadId']}"
        print(f"✅ PASS: Message sent. threadId={data['threadId']}")
        
        global thread_id
        thread_id = data["threadId"]
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5d: Jane → Kabir: POST /messages → 200, same threadId
    print("\n5d. Jane → Kabir: POST /messages → 200, same threadId")
    try:
        r = requests.post(
            f"{BASE_URL}/messages",
            json={"toEmail": "kabir@desertalab.com", "text": "Hi back! Thanks for reaching out."},
            cookies={"fm_session": "JANE_TOK"}
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "threadId" in data, "Missing 'threadId' field"
        assert data["threadId"] == thread_id, f"Expected same threadId={thread_id}, got {data['threadId']}"
        print(f"✅ PASS: Message sent. Same threadId={data['threadId']}")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5e: GET /api/messages/threads as Kabir → 1 thread
    print("\n5e. GET /api/messages/threads as Kabir → 1 thread")
    try:
        r = requests.get(f"{BASE_URL}/messages/threads", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "threads" in data, "Missing 'threads' field"
        assert isinstance(data["threads"], list), "'threads' should be an array"
        assert len(data["threads"]) == 1, f"Expected 1 thread, got {len(data['threads'])}"
        
        thread = data["threads"][0]
        assert thread["otherEmail"] == "jane@fm.dev", f"Expected otherEmail=jane@fm.dev, got {thread['otherEmail']}"
        assert "lastMessage" in thread, "Missing 'lastMessage' field"
        assert "Hi back" in thread["lastMessage"], f"Expected last message to be Jane's, got {thread['lastMessage']}"
        assert "unread" in thread, "Missing 'unread' field"
        assert thread["unread"] == 1, f"Expected unread=1, got {thread['unread']}"
        print(f"✅ PASS: 1 thread with otherEmail=jane@fm.dev, lastMessage='Hi back...', unread=1")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5f: GET /api/messages/thread/:otherEmail as Kabir → 2 messages
    print("\n5f. GET /api/messages/thread/jane%40fm.dev as Kabir → 2 messages")
    try:
        r = requests.get(f"{BASE_URL}/messages/thread/jane%40fm.dev", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "messages" in data, "Missing 'messages' field"
        assert isinstance(data["messages"], list), "'messages' should be an array"
        assert len(data["messages"]) == 2, f"Expected 2 messages, got {len(data['messages'])}"
        
        # Messages should be in ascending order (Kabir's first, then Jane's)
        msg1 = data["messages"][0]
        msg2 = data["messages"][1]
        assert msg1["fromEmail"] == "kabir@desertalab.com", "First message should be from Kabir"
        assert msg2["fromEmail"] == "jane@fm.dev", "Second message should be from Jane"
        print(f"✅ PASS: 2 messages in ascending order (Kabir's first, then Jane's)")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5g: After Kabir reads, GET /threads again → unread=0
    print("\n5g. After Kabir reads, GET /threads again → unread=0")
    try:
        r = requests.get(f"{BASE_URL}/messages/threads", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert len(data["threads"]) == 1, "Should have 1 thread"
        thread = data["threads"][0]
        assert thread["unread"] == 0, f"Expected unread=0 after reading, got {thread['unread']}"
        print(f"✅ PASS: unread=0 after Kabir read the thread")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 5h: GET /api/messages/thread/kabir%40desertalab.com as Jane → 2 messages
    print("\n5h. GET /api/messages/thread/kabir%40desertalab.com as Jane → 2 messages")
    try:
        r = requests.get(f"{BASE_URL}/messages/thread/kabir%40desertalab.com", cookies={"fm_session": "JANE_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "messages" in data, "Missing 'messages' field"
        assert len(data["messages"]) == 2, f"Expected 2 messages, got {len(data['messages'])}"
        
        # Both messages should now be marked as read for Jane
        for msg in data["messages"]:
            if msg["toEmail"] == "jane@fm.dev":
                # This is a message TO Jane, should have readAt
                assert "readAt" in msg, "Message to Jane should have readAt field"
        print(f"✅ PASS: 2 messages returned, both marked as read for Jane")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def test_attendance_live():
    """Test GET /api/attendance/live endpoint"""
    print("\n=== TEST 6: GET /api/attendance/live ===")
    
    # Test 6a: Without cookie → 403
    print("\n6a. Without cookie → 403")
    try:
        r = requests.get(f"{BASE_URL}/attendance/live")
        assert r.status_code == 403, f"Expected 403, got {r.status_code}"
        print(f"✅ PASS: Returns 403 without cookie")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 6b: With non-admin (Jane) cookie → 403
    print("\n6b. With non-admin (Jane) cookie → 403")
    try:
        r = requests.get(f"{BASE_URL}/attendance/live", cookies={"fm_session": "JANE_TOK"})
        assert r.status_code == 403, f"Expected 403, got {r.status_code}"
        print(f"✅ PASS: Returns 403 with non-admin cookie")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    # Test 6c: With admin (Kabir) cookie → 200 with fields
    print("\n6c. With admin (Kabir) cookie → 200 with fields")
    try:
        r = requests.get(f"{BASE_URL}/attendance/live", cookies={"fm_session": "KABIR_TOK"})
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        data = r.json()
        assert "total" in data, "Missing 'total' field"
        assert "checkedIn" in data, "Missing 'checkedIn' field"
        assert "notCheckedIn" in data, "Missing 'notCheckedIn' field"
        assert "rate" in data, "Missing 'rate' field"
        assert "recent" in data, "Missing 'recent' field"
        assert isinstance(data["total"], int), "'total' should be an integer"
        assert isinstance(data["checkedIn"], int), "'checkedIn' should be an integer"
        assert isinstance(data["notCheckedIn"], int), "'notCheckedIn' should be an integer"
        assert isinstance(data["rate"], int), "'rate' should be an integer (0-100)"
        assert isinstance(data["recent"], list), "'recent' should be an array"
        assert 0 <= data["rate"] <= 100, f"'rate' should be 0-100, got {data['rate']}"
        print(f"✅ PASS: Returns 200 with all required fields. total={data['total']}, checkedIn={data['checkedIn']}, rate={data['rate']}%")
    except AssertionError as e:
        print(f"❌ FAIL: {e}")
        return False
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return False
    
    return True

def main():
    """Run all Phase 2d tests"""
    print("=" * 80)
    print("PHASE 2D BACKEND TESTING - FounderMatch")
    print("Testing: Discover, Match Requests, Messaging, Live Attendance")
    print("=" * 80)
    
    # Setup
    setup_test_data()
    
    # Track results
    results = {
        "GET /api/discover": False,
        "POST /api/matches/request": False,
        "GET /api/matches/mine": False,
        "PATCH /api/matches/:id": False,
        "Messages (POST, GET threads, GET thread)": False,
        "GET /api/attendance/live": False,
    }
    
    # Run tests
    try:
        results["GET /api/discover"] = test_discover()
        results["POST /api/matches/request"] = test_match_request()
        results["GET /api/matches/mine"] = test_matches_mine()
        results["PATCH /api/matches/:id"] = test_match_patch()
        results["Messages (POST, GET threads, GET thread)"] = test_messages()
        results["GET /api/attendance/live"] = test_attendance_live()
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR: {e}")
    finally:
        # Cleanup
        cleanup_test_data()
    
    # Summary
    print("\n" + "=" * 80)
    print("TEST SUMMARY")
    print("=" * 80)
    
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    for test_name, result in results.items():
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status}: {test_name}")
    
    print(f"\nTotal: {passed}/{total} test groups passed")
    print("=" * 80)
    
    return passed == total

if __name__ == "__main__":
    success = main()
    exit(0 if success else 1)
