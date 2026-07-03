#!/usr/bin/env python3
"""
FounderMatch Phase 2b - Razorpay Payment Endpoints Test Suite
Tests all payment-related endpoints as per Phase 2b requirements
"""
import requests
import json
import os
import hmac
import hashlib
from pymongo import MongoClient
from uuid import uuid4

# Load environment variables
BASE_URL = os.getenv('NEXT_PUBLIC_BASE_URL', 'https://founder-connect-83.preview.emergentagent.com')
MONGO_URL = os.getenv('MONGO_URL', 'mongodb://localhost:27017')
DB_NAME = os.getenv('DB_NAME', 'foundermatch')
RAZORPAY_KEY_SECRET = os.getenv('RAZORPAY_KEY_SECRET', 'UJdFQojKQum4uPnrzoyx4ilD')
RAZORPAY_WEBHOOK_SECRET = os.getenv('RAZORPAY_WEBHOOK_SECRET', 'fm_wh_dev_ecret_change_me')

API_BASE = f"{BASE_URL}/api"

# MongoDB client
mongo_client = MongoClient(MONGO_URL)
db = mongo_client[DB_NAME]

print(f"🧪 FounderMatch Phase 2b - Razorpay Payment Tests")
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
# TEST 1: POST /api/payments/create-order - Missing applicationId
# ============================================================================
print("\n📋 TEST 1: POST /api/payments/create-order - Missing applicationId")
try:
    resp = requests.post(f"{API_BASE}/payments/create-order", json={}, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/payments/create-order - missing applicationId → 400", True)
    else:
        log_test("POST /api/payments/create-order - missing applicationId → 400", False, 
                f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/payments/create-order - missing applicationId", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 2: POST /api/payments/create-order - Unknown applicationId
# ============================================================================
print("\n📋 TEST 2: POST /api/payments/create-order - Unknown applicationId")
try:
    resp = requests.post(f"{API_BASE}/payments/create-order", 
                        json={"applicationId": "does-not-exist"}, timeout=10)
    
    if resp.status_code == 404:
        log_test("POST /api/payments/create-order - unknown applicationId → 404", True)
    else:
        log_test("POST /api/payments/create-order - unknown applicationId → 404", False, 
                f"Expected 404, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/payments/create-order - unknown applicationId", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 3: Create application for founder-tech and test create-order
# ============================================================================
print("\n📋 TEST 3: Create application (founder-tech) and test create-order")

founder_tech_app_id = None
founder_tech_order_id = None

try:
    # Create application
    payload = {
        "name": "Arjun Mehta",
        "email": "arjun.mehta@techventures.in",
        "category": "Founder Pass — Looking for Technical Co-founder",
        "categoryId": "founder-tech",
        "location": "Mumbai",
        "pitch": "Building AI-powered fintech platform"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        founder_tech_app_id = data.get('id')
        log_test("Create application (founder-tech)", True, f"App ID: {founder_tech_app_id}")
    else:
        log_test("Create application (founder-tech)", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("Create application (founder-tech)", False, f"Exception: {str(e)}")

# Test create-order for founder-tech
if founder_tech_app_id:
    try:
        resp = requests.post(f"{API_BASE}/payments/create-order", 
                            json={"applicationId": founder_tech_app_id}, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            
            # Check orderId starts with "order_"
            order_id = data.get('orderId')
            if order_id and order_id.startswith('order_'):
                log_test("Create-order (founder-tech) - orderId format", True, f"Order ID: {order_id}")
                founder_tech_order_id = order_id
            else:
                log_test("Create-order (founder-tech) - orderId format", False, f"Invalid orderId: {order_id}")
            
            # Check amount (2999 + 18% GST = 3538.82 → 353882 paise)
            expected_amount = 353882
            actual_amount = data.get('amount')
            if actual_amount == expected_amount:
                log_test("Create-order (founder-tech) - amount", True, f"Amount: {actual_amount} paise")
            else:
                log_test("Create-order (founder-tech) - amount", False, 
                        f"Expected {expected_amount}, got {actual_amount}")
            
            # Check currency
            if data.get('currency') == 'INR':
                log_test("Create-order (founder-tech) - currency", True)
            else:
                log_test("Create-order (founder-tech) - currency", False, f"Expected INR, got {data.get('currency')}")
            
            # Check keyId
            if data.get('keyId'):
                log_test("Create-order (founder-tech) - keyId present", True)
            else:
                log_test("Create-order (founder-tech) - keyId present", False)
            
            # Check applicationCode
            if data.get('applicationCode'):
                log_test("Create-order (founder-tech) - applicationCode present", True)
            else:
                log_test("Create-order (founder-tech) - applicationCode present", False)
            
            # Check prefill
            prefill = data.get('prefill', {})
            if prefill.get('name') and prefill.get('email'):
                log_test("Create-order (founder-tech) - prefill", True, 
                        f"Name: {prefill.get('name')}, Email: {prefill.get('email')}")
            else:
                log_test("Create-order (founder-tech) - prefill", False, f"Prefill: {prefill}")
            
            # Check breakdown
            breakdown = data.get('breakdown', {})
            expected_base = 2999
            expected_gst = round(2999 * 0.18, 2)
            expected_total = round(2999 + expected_gst, 2)
            
            if breakdown.get('baseAmount') == expected_base:
                log_test("Create-order (founder-tech) - breakdown.baseAmount", True, f"{expected_base}")
            else:
                log_test("Create-order (founder-tech) - breakdown.baseAmount", False, 
                        f"Expected {expected_base}, got {breakdown.get('baseAmount')}")
            
            # GST amount should be approximately 539.82
            actual_gst = breakdown.get('gstAmount')
            if actual_gst and abs(actual_gst - expected_gst) < 1:
                log_test("Create-order (founder-tech) - breakdown.gstAmount", True, f"~{actual_gst}")
            else:
                log_test("Create-order (founder-tech) - breakdown.gstAmount", False, 
                        f"Expected ~{expected_gst}, got {actual_gst}")
            
            # Total should be approximately 3538.82
            actual_total = breakdown.get('total')
            if actual_total and abs(actual_total - expected_total) < 1:
                log_test("Create-order (founder-tech) - breakdown.total", True, f"~{actual_total}")
            else:
                log_test("Create-order (founder-tech) - breakdown.total", False, 
                        f"Expected ~{expected_total}, got {actual_total}")
            
            # Verify payment doc in database
            payment_doc = db.payments.find_one({"razorpayOrderId": order_id})
            if payment_doc and payment_doc.get('status') == 'created':
                log_test("Create-order (founder-tech) - payment doc created", True, 
                        f"Status: {payment_doc.get('status')}")
            else:
                log_test("Create-order (founder-tech) - payment doc created", False, 
                        f"Payment doc: {payment_doc}")
        else:
            log_test("Create-order (founder-tech)", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("Create-order (founder-tech)", False, f"Exception: {str(e)}")
else:
    log_test("Create-order (founder-tech)", False, "No application ID available")

# ============================================================================
# TEST 4: Create application for community and test create-order
# ============================================================================
print("\n📋 TEST 4: Create application (community) and test create-order")

community_app_id = None

try:
    # Create application
    payload = {
        "name": "Sneha Patel",
        "email": "sneha.patel@community.in",
        "category": "Community Pass",
        "categoryId": "community",
        "location": "Pune"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        community_app_id = data.get('id')
        log_test("Create application (community)", True, f"App ID: {community_app_id}")
    else:
        log_test("Create application (community)", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("Create application (community)", False, f"Exception: {str(e)}")

# Test create-order for community
if community_app_id:
    try:
        resp = requests.post(f"{API_BASE}/payments/create-order", 
                            json={"applicationId": community_app_id}, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            
            # Check amount (299 + 18% GST = 352.82 → 35282 paise)
            expected_amount = 35282
            actual_amount = data.get('amount')
            if actual_amount == expected_amount:
                log_test("Create-order (community) - amount", True, f"Amount: {actual_amount} paise")
            else:
                log_test("Create-order (community) - amount", False, 
                        f"Expected {expected_amount}, got {actual_amount}")
            
            # Check breakdown
            breakdown = data.get('breakdown', {})
            if breakdown.get('baseAmount') == 299:
                log_test("Create-order (community) - breakdown.baseAmount", True, "299")
            else:
                log_test("Create-order (community) - breakdown.baseAmount", False, 
                        f"Expected 299, got {breakdown.get('baseAmount')}")
        else:
            log_test("Create-order (community)", False, f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("Create-order (community)", False, f"Exception: {str(e)}")
else:
    log_test("Create-order (community)", False, "No application ID available")

# ============================================================================
# TEST 5: Create-order for invite-only categories should FAIL
# ============================================================================
print("\n📋 TEST 5: Create-order for invite-only categories (investor)")

investor_app_id = None

try:
    # Create application for investor
    payload = {
        "name": "Vikram Singh",
        "email": "vikram.singh@vc.in",
        "category": "Investor Pass",
        "categoryId": "investor"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        investor_app_id = data.get('id')
        log_test("Create application (investor)", True, f"App ID: {investor_app_id}")
    else:
        log_test("Create application (investor)", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("Create application (investor)", False, f"Exception: {str(e)}")

# Test create-order for investor (should fail)
if investor_app_id:
    try:
        resp = requests.post(f"{API_BASE}/payments/create-order", 
                            json={"applicationId": investor_app_id}, timeout=10)
        
        if resp.status_code == 400:
            error_msg = resp.json().get('error', '')
            if 'invite' in error_msg.lower() or 'cannot be paid online' in error_msg.lower():
                log_test("Create-order (investor) - invite-only → 400", True, f"Error: {error_msg}")
            else:
                log_test("Create-order (investor) - invite-only → 400", False, 
                        f"Wrong error message: {error_msg}")
        else:
            log_test("Create-order (investor) - invite-only → 400", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("Create-order (investor) - invite-only", False, f"Exception: {str(e)}")
else:
    log_test("Create-order (investor)", False, "No application ID available")

# Test for sponsor category
print("\n📋 TEST 6: Create-order for invite-only categories (sponsor)")

sponsor_app_id = None

try:
    # Create application for sponsor
    payload = {
        "name": "Ravi Kumar",
        "email": "ravi.kumar@sponsor.in",
        "category": "Sponsor Pass",
        "categoryId": "sponsor"
    }
    resp = requests.post(f"{API_BASE}/applications", json=payload, timeout=10)
    
    if resp.status_code == 200:
        data = resp.json()
        sponsor_app_id = data.get('id')
        log_test("Create application (sponsor)", True, f"App ID: {sponsor_app_id}")
    else:
        log_test("Create application (sponsor)", False, f"Status {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("Create application (sponsor)", False, f"Exception: {str(e)}")

# Test create-order for sponsor (should fail)
if sponsor_app_id:
    try:
        resp = requests.post(f"{API_BASE}/payments/create-order", 
                            json={"applicationId": sponsor_app_id}, timeout=10)
        
        if resp.status_code == 400:
            error_msg = resp.json().get('error', '')
            if 'invite' in error_msg.lower() or 'cannot be paid online' in error_msg.lower():
                log_test("Create-order (sponsor) - invite-only → 400", True, f"Error: {error_msg}")
            else:
                log_test("Create-order (sponsor) - invite-only → 400", False, 
                        f"Wrong error message: {error_msg}")
        else:
            log_test("Create-order (sponsor) - invite-only → 400", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("Create-order (sponsor) - invite-only", False, f"Exception: {str(e)}")
else:
    log_test("Create-order (sponsor)", False, "No application ID available")

# ============================================================================
# TEST 7: POST /api/payments/verify - Missing fields
# ============================================================================
print("\n📋 TEST 7: POST /api/payments/verify - Missing fields")
try:
    resp = requests.post(f"{API_BASE}/payments/verify", json={}, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/payments/verify - missing fields → 400", True)
    else:
        log_test("POST /api/payments/verify - missing fields → 400", False, 
                f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/payments/verify - missing fields", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 8: POST /api/payments/verify - Invalid signature
# ============================================================================
print("\n📋 TEST 8: POST /api/payments/verify - Invalid signature")
try:
    payload = {
        "razorpay_order_id": "order_test123",
        "razorpay_payment_id": "pay_test123",
        "razorpay_signature": "invalid_signature"
    }
    resp = requests.post(f"{API_BASE}/payments/verify", json=payload, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/payments/verify - invalid signature → 400", True)
    else:
        log_test("POST /api/payments/verify - invalid signature → 400", False, 
                f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/payments/verify - invalid signature", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 9: POST /api/payments/verify - Valid signature
# ============================================================================
print("\n📋 TEST 9: POST /api/payments/verify - Valid signature")

verified_app_id = None
verified_ticket_id = None

if founder_tech_order_id:
    try:
        # Generate valid signature
        fake_payment_id = f"pay_test_verified_{uuid4().hex[:8]}"
        message = f"{founder_tech_order_id}|{fake_payment_id}"
        signature = hmac.new(
            RAZORPAY_KEY_SECRET.encode(),
            message.encode(),
            hashlib.sha256
        ).hexdigest()
        
        payload = {
            "razorpay_order_id": founder_tech_order_id,
            "razorpay_payment_id": fake_payment_id,
            "razorpay_signature": signature
        }
        
        resp = requests.post(f"{API_BASE}/payments/verify", json=payload, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            
            # Check success
            if data.get('success') == True:
                log_test("POST /api/payments/verify - success field", True)
            else:
                log_test("POST /api/payments/verify - success field", False, f"success: {data.get('success')}")
            
            # Check applicationId
            verified_app_id = data.get('applicationId')
            if verified_app_id:
                log_test("POST /api/payments/verify - applicationId present", True, f"App ID: {verified_app_id}")
            else:
                log_test("POST /api/payments/verify - applicationId present", False)
            
            # Check ticket
            ticket = data.get('ticket', {})
            if ticket.get('id') and ticket.get('ticketCode') and ticket.get('qrData'):
                verified_ticket_id = ticket.get('id')
                log_test("POST /api/payments/verify - ticket fields", True, 
                        f"Ticket: {ticket.get('ticketCode')}")
            else:
                log_test("POST /api/payments/verify - ticket fields", False, f"Ticket: {ticket}")
            
            # Check invoiceNumber
            if data.get('invoiceNumber'):
                log_test("POST /api/payments/verify - invoiceNumber present", True, 
                        f"Invoice: {data.get('invoiceNumber')}")
            else:
                log_test("POST /api/payments/verify - invoiceNumber present", False)
            
            # Verify application status in database
            if verified_app_id:
                app_doc = db.applications.find_one({"id": verified_app_id})
                if app_doc:
                    if app_doc.get('status') == 'paid':
                        log_test("Verify - application status='paid'", True)
                    else:
                        log_test("Verify - application status='paid'", False, 
                                f"Status: {app_doc.get('status')}")
                    
                    if app_doc.get('ticketId'):
                        log_test("Verify - application has ticketId", True)
                    else:
                        log_test("Verify - application has ticketId", False)
                    
                    if app_doc.get('ticketCode'):
                        log_test("Verify - application has ticketCode", True)
                    else:
                        log_test("Verify - application has ticketCode", False)
                    
                    if app_doc.get('invoiceNumber'):
                        log_test("Verify - application has invoiceNumber", True)
                    else:
                        log_test("Verify - application has invoiceNumber", False)
                else:
                    log_test("Verify - application in DB", False, "Application not found")
            
            # Verify ticket in database
            if verified_app_id:
                ticket_doc = db.tickets.find_one({"applicationId": verified_app_id})
                if ticket_doc:
                    log_test("Verify - ticket doc created", True, f"Ticket ID: {ticket_doc.get('id')}")
                else:
                    log_test("Verify - ticket doc created", False, "Ticket not found in DB")
            
            # Verify payment status in database
            payment_doc = db.payments.find_one({"razorpayOrderId": founder_tech_order_id})
            if payment_doc:
                if payment_doc.get('status') == 'paid':
                    log_test("Verify - payment status='paid'", True)
                else:
                    log_test("Verify - payment status='paid'", False, 
                            f"Status: {payment_doc.get('status')}")
                
                if payment_doc.get('razorpayPaymentId') == fake_payment_id:
                    log_test("Verify - payment has razorpayPaymentId", True)
                else:
                    log_test("Verify - payment has razorpayPaymentId", False, 
                            f"Payment ID: {payment_doc.get('razorpayPaymentId')}")
                
                if payment_doc.get('invoiceNumber'):
                    log_test("Verify - payment has invoiceNumber", True)
                else:
                    log_test("Verify - payment has invoiceNumber", False)
            else:
                log_test("Verify - payment in DB", False, "Payment not found")
        else:
            log_test("POST /api/payments/verify - valid signature", False, 
                    f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("POST /api/payments/verify - valid signature", False, f"Exception: {str(e)}")
else:
    log_test("POST /api/payments/verify - valid signature", False, "No order ID available")

# ============================================================================
# TEST 10: GET /api/tickets/:applicationId - Unknown
# ============================================================================
print("\n📋 TEST 10: GET /api/tickets/:applicationId - Unknown")
try:
    unknown_id = str(uuid4())
    resp = requests.get(f"{API_BASE}/tickets/{unknown_id}", timeout=10)
    
    if resp.status_code == 404:
        log_test("GET /api/tickets/:applicationId - unknown → 404", True)
    else:
        log_test("GET /api/tickets/:applicationId - unknown → 404", False, 
                f"Expected 404, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("GET /api/tickets/:applicationId - unknown", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 11: GET /api/tickets/:applicationId - Known
# ============================================================================
print("\n📋 TEST 11: GET /api/tickets/:applicationId - Known")

if verified_app_id:
    try:
        resp = requests.get(f"{API_BASE}/tickets/{verified_app_id}", timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            
            # Check ticket
            ticket = data.get('ticket', {})
            if ticket.get('ticketCode') and ticket.get('qrData'):
                log_test("GET /api/tickets/:applicationId - ticket fields", True, 
                        f"Ticket: {ticket.get('ticketCode')}")
            else:
                log_test("GET /api/tickets/:applicationId - ticket fields", False, f"Ticket: {ticket}")
            
            # Check application
            application = data.get('application', {})
            if application.get('name') and application.get('email') and application.get('category') and application.get('applicationCode'):
                log_test("GET /api/tickets/:applicationId - application fields", True, 
                        f"App: {application.get('applicationCode')}")
            else:
                log_test("GET /api/tickets/:applicationId - application fields", False, 
                        f"Application: {application}")
        else:
            log_test("GET /api/tickets/:applicationId - known", False, 
                    f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("GET /api/tickets/:applicationId - known", False, f"Exception: {str(e)}")
else:
    log_test("GET /api/tickets/:applicationId - known", False, "No verified application ID available")

# ============================================================================
# TEST 12: POST /api/webhooks/razorpay - Missing signature
# ============================================================================
print("\n📋 TEST 12: POST /api/webhooks/razorpay - Missing signature")
try:
    body = {"event": "payment.captured"}
    resp = requests.post(f"{API_BASE}/webhooks/razorpay", json=body, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/webhooks/razorpay - missing signature → 400", True)
    else:
        log_test("POST /api/webhooks/razorpay - missing signature → 400", False, 
                f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/webhooks/razorpay - missing signature", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 13: POST /api/webhooks/razorpay - Wrong signature
# ============================================================================
print("\n📋 TEST 13: POST /api/webhooks/razorpay - Wrong signature")
try:
    body = {"event": "payment.captured"}
    headers = {"X-Razorpay-Signature": "wrong_signature"}
    resp = requests.post(f"{API_BASE}/webhooks/razorpay", json=body, headers=headers, timeout=10)
    
    if resp.status_code == 400:
        log_test("POST /api/webhooks/razorpay - wrong signature → 400", True)
    else:
        log_test("POST /api/webhooks/razorpay - wrong signature → 400", False, 
                f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
except Exception as e:
    log_test("POST /api/webhooks/razorpay - wrong signature", False, f"Exception: {str(e)}")

# ============================================================================
# TEST 14: POST /api/webhooks/razorpay - Valid signature
# ============================================================================
print("\n📋 TEST 14: POST /api/webhooks/razorpay - Valid signature")

if founder_tech_order_id:
    try:
        # Create webhook payload
        webhook_body = {
            "event": "payment.captured",
            "payload": {
                "payment": {
                    "entity": {
                        "order_id": founder_tech_order_id
                    }
                }
            }
        }
        
        # Convert to JSON string for signature
        body_str = json.dumps(webhook_body)
        
        # Generate valid signature
        signature = hmac.new(
            RAZORPAY_WEBHOOK_SECRET.encode(),
            body_str.encode(),
            hashlib.sha256
        ).hexdigest()
        
        headers = {
            "X-Razorpay-Signature": signature,
            "Content-Type": "application/json"
        }
        
        resp = requests.post(f"{API_BASE}/webhooks/razorpay", data=body_str, headers=headers, timeout=10)
        
        if resp.status_code == 200:
            data = resp.json()
            if data.get('received') == True:
                log_test("POST /api/webhooks/razorpay - valid signature → 200", True, 
                        f"Response: {data}")
            else:
                log_test("POST /api/webhooks/razorpay - valid signature", False, 
                        f"Expected {{received:true}}, got {data}")
        else:
            log_test("POST /api/webhooks/razorpay - valid signature", False, 
                    f"Status {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("POST /api/webhooks/razorpay - valid signature", False, f"Exception: {str(e)}")
else:
    log_test("POST /api/webhooks/razorpay - valid signature", False, "No order ID available")

# ============================================================================
# TEST 15: Retry paying an already-paid application
# ============================================================================
print("\n📋 TEST 15: Retry paying an already-paid application")

if verified_app_id:
    try:
        resp = requests.post(f"{API_BASE}/payments/create-order", 
                            json={"applicationId": verified_app_id}, timeout=10)
        
        if resp.status_code == 400:
            error_msg = resp.json().get('error', '')
            if 'already paid' in error_msg.lower():
                log_test("Create-order - already paid → 400", True, f"Error: {error_msg}")
            else:
                log_test("Create-order - already paid → 400", False, 
                        f"Wrong error message: {error_msg}")
        else:
            log_test("Create-order - already paid → 400", False, 
                    f"Expected 400, got {resp.status_code}: {resp.text[:200]}")
    except Exception as e:
        log_test("Create-order - already paid", False, f"Exception: {str(e)}")
else:
    log_test("Create-order - already paid", False, "No verified application ID available")

# ============================================================================
# CLEANUP
# ============================================================================
print("\n📋 Cleanup test data")
try:
    # Clean up test applications
    if founder_tech_app_id:
        db.applications.delete_one({"id": founder_tech_app_id})
    if community_app_id:
        db.applications.delete_one({"id": community_app_id})
    if investor_app_id:
        db.applications.delete_one({"id": investor_app_id})
    if sponsor_app_id:
        db.applications.delete_one({"id": sponsor_app_id})
    
    # Clean up test payments
    if founder_tech_order_id:
        db.payments.delete_many({"razorpayOrderId": founder_tech_order_id})
    
    # Clean up test tickets
    if verified_app_id:
        db.tickets.delete_many({"applicationId": verified_app_id})
    
    log_test("Cleanup test data", True, "All test data cleaned up")
except Exception as e:
    log_test("Cleanup test data", False, f"Exception: {str(e)}")

# ============================================================================
# SUMMARY
# ============================================================================
print("\n" + "=" * 80)
print("📊 TEST SUMMARY - Phase 2b Razorpay Payment Endpoints")
print("=" * 80)
print(f"Total Tests: {test_results['total']}")
print(f"✅ Passed: {len(test_results['passed'])}")
print(f"❌ Failed: {len(test_results['failed'])}")

if test_results['failed']:
    print("\n❌ Failed Tests:")
    for test in test_results['failed']:
        print(f"   - {test}")
else:
    print("\n🎉 All tests passed!")

print("\n" + "=" * 80)

# Close MongoDB connection
mongo_client.close()

# Exit with appropriate code
exit(0 if len(test_results['failed']) == 0 else 1)
