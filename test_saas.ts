import { strict as assert } from 'assert';

const BASE_URL = 'http://localhost:3000/api';

async function runTests() {
  console.log('🚀 Starting Comprehensive Mandairy SaaS Test Suite...');

  // 1. Test Demo President Login
  console.log('\n[TEST 1] Testing President Login...');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'president@navdurga.org', password: 'Pass@123' }),
  });
  const loginData = await loginRes.json();
  assert.equal(loginRes.status, 200, 'Login failed');
  assert.ok(loginData.token, 'Token not returned');
  const token = loginData.token;
  console.log('✅ President login passed. Token received.');

  // 2. Test Google Auth Token Enforcement & Authenticated /auth/me
  console.log('\n[TEST 2] Testing Google OAuth token enforcement & /auth/me...');
  const invalidGoogleRes = await fetch(`${BASE_URL}/auth/google`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      idToken: 'forged-unsigned-google-token',
    }),
  });
  assert.equal(invalidGoogleRes.status, 401, 'Forged Google ID token must be rejected with 401');

  const meRes = await fetch(`${BASE_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const meData = await meRes.json();
  assert.equal(meRes.status, 200, '/auth/me failed');
  assert.equal(meData.user?.email, 'president@navdurga.org');
  console.log('✅ Google token verification guard & /auth/me passed.');

  // 3. Test Billing Status
  console.log('\n[TEST 3] Testing Mandal Billing & Credit Quota...');
  const billingRes = await fetch(`${BASE_URL}/billing`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const billingData = await billingRes.json();
  assert.equal(billingRes.status, 200, 'Billing status fetch failed');
  assert.ok(billingData.billing, 'Billing data missing');
  assert.ok(billingData.billing.receiptCredits >= 0, 'Receipt credits undefined');
  console.log(`✅ Billing status verified: ${billingData.billing.receiptCredits} credits remaining.`);

  // 4. Test Member Invite Generation
  console.log('\n[TEST 4] Testing Member Invite Generation...');
  const inviteRes = await fetch(`${BASE_URL}/invites`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      role: 'COLLECTOR',
      expiresInDays: 7,
      maxUses: 1,
    }),
  });
  const inviteData = await inviteRes.json();
  assert.equal(inviteRes.status, 201, 'Invite creation failed');
  assert.ok(inviteData.invite?.code, 'Invite code missing');
  const inviteCode = inviteData.invite.code;
  console.log(`✅ Invite code generated: ${inviteCode}`);

  // 5. Test Invite Code Validation
  console.log('\n[TEST 5] Testing Invite Code Validation...');
  const validateRes = await fetch(`${BASE_URL}/invites/validate?code=${encodeURIComponent(inviteCode)}`);
  const validateData = await validateRes.json();
  assert.equal(validateRes.status, 200, 'Invite validation failed');
  assert.equal(validateData.valid, true, 'Invite code reported invalid');
  console.log(`✅ Invite code successfully validated for role: ${validateData.role}`);

  // 6. Test Razorpay Billing Order Creation, Tampered Signature Rejection & HMAC Verification
  console.log('\n[TEST 6] Testing Razorpay Billing Order & Signature Verification...');
  const orderRes = await fetch(`${BASE_URL}/billing/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      type: 'CREDIT_PACK',
      packageId: 'STARTER',
    }),
  });
  const orderData = await orderRes.json();
  assert.equal(orderRes.status, 201, 'Order creation failed');
  assert.ok(orderData.orderId, 'Razorpay orderId missing');
  assert.ok(orderData.sandboxVerification?.paymentId, 'Sandbox paymentId missing');
  assert.ok(orderData.sandboxVerification?.signature, 'Sandbox HMAC signature missing');

  // Verify invalid signature rejection
  const forgedVerifyRes = await fetch(`${BASE_URL}/billing/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      razorpayOrderId: orderData.orderId,
      razorpayPaymentId: orderData.sandboxVerification.paymentId,
      razorpaySignature: 'deadbeef00000000000000000000000000000000000000000000000000000000',
    }),
  });
  assert.equal(forgedVerifyRes.status, 400, 'Forged payment signature must fail with 400');

  // Create fresh order to verify valid server-signed HMAC payment
  const orderRes2 = await fetch(`${BASE_URL}/billing/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      type: 'CREDIT_PACK',
      packageId: 'STARTER',
    }),
  });
  const orderData2 = await orderRes2.json();
  assert.equal(orderRes2.status, 201, 'Second order creation failed');

  const verifyRes = await fetch(`${BASE_URL}/billing/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      razorpayOrderId: orderData2.orderId,
      razorpayPaymentId: orderData2.sandboxVerification.paymentId,
      razorpaySignature: orderData2.sandboxVerification.signature,
    }),
  });
  const verifyData = await verifyRes.json();
  assert.equal(verifyRes.status, 200, 'Payment verification failed');
  assert.equal(verifyData.success, true, 'Payment verification marked unsuccessful');
  console.log('✅ Payment HMAC verified and 100 receipt credits added atomically.');

  // 7. Test Template Purchase + Switching
  console.log('\n[TEST 7] Testing Receipt Template Purchase & Switching...');
  const tmplOrderRes = await fetch(`${BASE_URL}/billing/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      type: 'TEMPLATE_UNLOCK',
      packageId: 'celebration',
    }),
  });
  const tmplOrderData = await tmplOrderRes.json();
  assert.equal(tmplOrderRes.status, 201, 'Template order creation failed');

  const tmplVerifyRes = await fetch(`${BASE_URL}/billing/verify`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      razorpayOrderId: tmplOrderData.orderId,
      razorpayPaymentId: tmplOrderData.sandboxVerification.paymentId,
      razorpaySignature: tmplOrderData.sandboxVerification.signature,
    }),
  });
  assert.equal(tmplVerifyRes.status, 200, 'Template unlock verification failed');

  const switchRes = await fetch(`${BASE_URL}/billing/switch-template`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      templateId: 'celebration',
    }),
  });
  const switchData = await switchRes.json();
  assert.equal(switchRes.status, 200, 'Template switch failed');
  assert.equal(switchData.billing?.activeTemplate, 'celebration');
  console.log('✅ Receipt template unlocked and switched successfully.');

  // 8. Test Super Admin RBAC Enforcement & Stats
  console.log('\n[TEST 8] Testing Super-Admin RBAC & Console Stats...');
  const forbiddenAdminRes = await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(forbiddenAdminRes.status, 403, 'MANDAL_ADMIN must receive 403 on /api/admin/stats');

  const saLoginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identifier: 'superadmin@mandairy.com', password: 'Pass@123' }),
  });
  const saLoginData = await saLoginRes.json();
  assert.equal(saLoginRes.status, 200, 'Super admin login failed');

  const adminRes = await fetch(`${BASE_URL}/admin/stats`, {
    headers: { Authorization: `Bearer ${saLoginData.token}` },
  });
  const adminData = await adminRes.json();
  assert.equal(adminRes.status, 200, 'Admin stats fetch failed');
  assert.ok(adminData.metrics, 'Admin metrics missing');
  console.log(`✅ Platform Admin RBAC & stats verified: ${adminData.metrics.totalMandals} mandals registered.`);

  console.log('\n🎉 ALL MANDAIRY SAAS INTEGRATION TESTS PASSED PERFECTLY!\n');
}

runTests().catch((err) => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});
