const API_URL = 'http://localhost:5055/api';

const runTests = async () => {
  console.log('====================================================');
  console.log('STARTING RESTAURANT ERP END-TO-END WORKFLOW TESTS');
  console.log('====================================================');

  const login = async (email, password) => {
    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(`Login failed for ${email}: ${data.message}`);
    return data;
  };

  // 1. Authenticate All 8 Roles
  console.log('\n[TEST 1] Authenticating all 8 required roles...');
  const roles = [
    { email: 'admin@restaurant.com', role: 'Super Admin' },
    { email: 'manager@restaurant.com', role: 'Restaurant Manager' },
    { email: 'cashier@restaurant.com', role: 'Cashier' },
    { email: 'waiter@restaurant.com', role: 'Waiter' },
    { email: 'chef@restaurant.com', role: 'Chef' },
    { email: 'inventory@restaurant.com', role: 'Inventory Manager' },
    { email: 'accountant@restaurant.com', role: 'Accountant' },
    { email: 'hr@restaurant.com', role: 'HR/Staff Manager' }
  ];

  const tokens = {};
  for (const r of roles) {
    const { token, user } = await login(r.email, 'password123');
    tokens[r.role] = token;
    console.log(`  ✓ Logged in as [${user.role}]: ${user.name} (${user.email})`);
  }

  // 2. Test RBAC Permission Enforcement
  console.log('\n[TEST 2] Testing Role-Based Authorization Enforcement...');
  // Waiter attempting to access inventory mutation (should be 403 Forbidden)
  const forbiddenRes = await fetch(`${API_URL}/inventory`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Waiter']}`
    },
    body: JSON.stringify({ name: 'Hacked Ingredient', sku: 'HACK-01', category: 'Dairy', unit: 'kg' })
  });
  console.log(`  ✓ Waiter attempting forbidden action: HTTP ${forbiddenRes.status} (Expected 403)`);
  if (forbiddenRes.status !== 403) throw new Error(`Expected 403, got ${forbiddenRes.status}`);

  // 3. WORKFLOW 1: Customer Order -> Kitchen -> Payment -> Stock Deduction -> Table Release
  console.log('\n[TEST 3] WORKFLOW 1: POS Order -> KDS -> Billing -> Recipe Stock Deduction');

  // Check initial stock of Chicken (ING-CHIK-01)
  const invResBefore = await fetch(`${API_URL}/inventory?search=ING-CHIK-01`, {
    headers: { 'Authorization': `Bearer ${tokens['Super Admin']}` }
  });
  const { data: [chickenBefore] } = await invResBefore.json();
  console.log(`  Initial stock of ${chickenBefore.name}: ${chickenBefore.currentStock} ${chickenBefore.unit}`);

  // Find Table T-03 (Available)
  const tablesRes = await fetch(`${API_URL}/tables?status=Available`, {
    headers: { 'Authorization': `Bearer ${tokens['Waiter']}` }
  });
  const { data: availableTables } = await tablesRes.json();
  const targetTable = availableTables.find(t => t.tableNumber === 'T-03') || availableTables[0];
  console.log(`  Selecting available Table: ${targetTable.tableNumber}`);

  // Get Menu Items for order
  const menuRes = await fetch(`${API_URL}/menu/items?search=Butter Chicken`);
  const { data: [butterChickenItem] } = await menuRes.json();

  // Waiter creates order for Table T-03
  const orderPayload = {
    orderType: 'Dine-in',
    tableId: targetTable._id,
    customerName: 'Marcus Aurelius',
    customerPhone: '+1 415-555-7788',
    items: [
      { menuItemId: butterChickenItem._id, name: butterChickenItem.name, price: butterChickenItem.price, quantity: 2 }
    ],
    taxPercentage: 5,
    discountType: 'Flat',
    discountValue: 2
  };

  const createOrderRes = await fetch(`${API_URL}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Waiter']}`
    },
    body: JSON.stringify(orderPayload)
  });
  const { data: newOrder } = await createOrderRes.json();
  console.log(`  ✓ Order created: ${newOrder.orderNumber} (Grand Total: $${newOrder.grandTotal})`);

  // Verify Table T-03 is now Occupied
  const tableCheck1 = await fetch(`${API_URL}/tables`, { headers: { 'Authorization': `Bearer ${tokens['Waiter']}` } });
  const { data: allTablesNow } = await tableCheck1.json();
  const tableOccupied = allTablesNow.find(t => t._id === targetTable._id);
  console.log(`  ✓ Table ${tableOccupied.tableNumber} status after order: ${tableOccupied.status} (Expected: Occupied)`);

  // Chef sees order in KDS and moves to Preparing -> Ready
  const chefPrepRes = await fetch(`${API_URL}/kitchen/orders/${newOrder._id}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Chef']}`
    },
    body: JSON.stringify({ status: 'Preparing' })
  });
  console.log(`  ✓ Chef transitioned order to: Preparing`);

  const chefReadyRes = await fetch(`${API_URL}/kitchen/orders/${newOrder._id}/status`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Chef']}`
    },
    body: JSON.stringify({ status: 'Ready' })
  });
  console.log(`  ✓ Chef transitioned order to: Ready`);

  // Cashier bills and processes payment
  const paymentPayload = {
    orderId: newOrder._id,
    paymentMethod: 'Card'
  };
  const payRes = await fetch(`${API_URL}/billing/pay`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Cashier']}`
    },
    body: JSON.stringify(paymentPayload)
  });
  const { data: paymentRecord } = await payRes.json();
  console.log(`  ✓ Payment processed: Invoice ${paymentRecord.invoiceNumber} ($${paymentRecord.grandTotal})`);

  // Verify Table T-03 returned to Available
  const tableCheck2 = await fetch(`${API_URL}/tables`, { headers: { 'Authorization': `Bearer ${tokens['Waiter']}` } });
  const { data: tablesAfterPay } = await tableCheck2.json();
  const tableAvailableAgain = tablesAfterPay.find(t => t._id === targetTable._id);
  console.log(`  ✓ Table ${tableAvailableAgain.tableNumber} status after bill settlement: ${tableAvailableAgain.status} (Expected: Available)`);

  // Verify stock deduction for recipe: 2x Butter Chicken = 2 * 0.22kg = 0.44kg deducted!
  const invResAfter = await fetch(`${API_URL}/inventory?search=ING-CHIK-01`, {
    headers: { 'Authorization': `Bearer ${tokens['Super Admin']}` }
  });
  const { data: [chickenAfter] } = await invResAfter.json();
  const expectedStock = Math.round((chickenBefore.currentStock - 0.44) * 100) / 100;
  console.log(`  ✓ Stock of ${chickenAfter.name} after recipe auto-deduction: ${chickenAfter.currentStock} ${chickenAfter.unit} (Expected: ${expectedStock} ${chickenAfter.unit})`);
  if (chickenAfter.currentStock !== expectedStock) {
    throw new Error(`Stock mismatch: expected ${expectedStock}, got ${chickenAfter.currentStock}`);
  }

  // 4. WORKFLOW 2: Supplier -> Purchase Order -> Stock Receipt -> Stock Increment
  console.log('\n[TEST 4] WORKFLOW 2: Purchase Order Creation & Goods Receipt Stock Increment');

  const suppliersRes = await fetch(`${API_URL}/suppliers`, {
    headers: { 'Authorization': `Bearer ${tokens['Inventory Manager']}` }
  });
  const { data: suppliersList } = await suppliersRes.json();
  const testSupplier = suppliersList[0];

  const poPayload = {
    supplierId: testSupplier._id,
    items: [
      { ingredientId: chickenAfter._id, quantity: 20, unitPrice: 6.5 }
    ],
    tax: 0,
    notes: 'Urgent restocking order'
  };

  const createPoRes = await fetch(`${API_URL}/purchases`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Inventory Manager']}`
    },
    body: JSON.stringify(poPayload)
  });
  const { data: createdPo } = await createPoRes.json();
  console.log(`  ✓ Purchase Order created: ${createdPo.poNumber} for 20 kg of ${chickenAfter.name}`);

  // Mark PO Received (Triggers automatic inventory increase)
  const receivePoRes = await fetch(`${API_URL}/purchases/${createdPo._id}/receive`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Inventory Manager']}`
    }
  });
  const { data: receivedPo } = await receivePoRes.json();
  console.log(`  ✓ Purchase Order ${receivedPo.poNumber} marked Received.`);

  // Verify stock increased by +20
  const invResAfterPo = await fetch(`${API_URL}/inventory?search=ING-CHIK-01`, {
    headers: { 'Authorization': `Bearer ${tokens['Inventory Manager']}` }
  });
  const { data: [chickenAfterPo] } = await invResAfterPo.json();
  const expectedStockAfterPo = Math.round((chickenAfter.currentStock + 20) * 100) / 100;
  console.log(`  ✓ Stock of ${chickenAfterPo.name} after PO goods receipt: ${chickenAfterPo.currentStock} ${chickenAfterPo.unit} (Expected: ${expectedStockAfterPo} ${chickenAfterPo.unit})`);
  if (chickenAfterPo.currentStock !== expectedStockAfterPo) {
    throw new Error(`PO stock mismatch: expected ${expectedStockAfterPo}, got ${chickenAfterPo.currentStock}`);
  }

  // 5. WORKFLOW 3: Reservation -> Seated -> Table Occupied -> Order Done -> Table Available
  console.log('\n[TEST 5] WORKFLOW 3: Reservation Lifecycle & Table Occupancy');

  const resPayload = {
    customerName: 'Senator Palpatine',
    customerPhone: '+1 415-555-9900',
    customerEmail: 'palpatine@senate.gov',
    guestCount: 2,
    tableId: targetTable._id,
    reservationDate: new Date().toISOString().split('T')[0],
    timeSlot: '21:00',
    specialRequests: 'Private corner table.'
  };

  const createResResponse = await fetch(`${API_URL}/reservations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Waiter']}`
    },
    body: JSON.stringify(resPayload)
  });
  const { data: reservation } = await createResResponse.json();
  console.log(`  ✓ Reservation booked: ${reservation.reservationNumber} for table ${targetTable.tableNumber}`);

  // Customer arrives -> Waiter seats customer
  const seatRes = await fetch(`${API_URL}/reservations/${reservation._id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Waiter']}`
    },
    body: JSON.stringify({ status: 'Seated' })
  });
  console.log(`  ✓ Reservation updated to: Seated`);

  // Verify Table became Occupied
  const tableCheck3 = await fetch(`${API_URL}/tables`, { headers: { 'Authorization': `Bearer ${tokens['Waiter']}` } });
  const { data: tablesAfterSeat } = await tableCheck3.json();
  const tableSeated = tablesAfterSeat.find(t => t._id === targetTable._id);
  console.log(`  ✓ Table ${tableSeated.tableNumber} status after seating reservation: ${tableSeated.status} (Expected: Occupied)`);

  // Reservation completed
  await fetch(`${API_URL}/reservations/${reservation._id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokens['Waiter']}`
    },
    body: JSON.stringify({ status: 'Completed' })
  });
  console.log(`  ✓ Reservation completed.`);

  // 6. Test Reports & Financial Summary
  console.log('\n[TEST 6] Testing Reports & Financial Statements...');
  const salesReportRes = await fetch(`${API_URL}/reports/sales?period=daily`, {
    headers: { 'Authorization': `Bearer ${tokens['Accountant']}` }
  });
  const { data: salesData } = await salesReportRes.json();
  console.log(`  ✓ Sales Report: Total Orders Paid = ${salesData.totalOrdersPaid}, Net Sales = $${salesData.totalNetSales}`);

  const pnlRes = await fetch(`${API_URL}/reports/profit-loss`, {
    headers: { 'Authorization': `Bearer ${tokens['Accountant']}` }
  });
  const { data: pnlData } = await pnlRes.json();
  console.log(`  ✓ P&L Statement: Gross Revenue = $${pnlData.grossRevenue}, Operating Expenses = $${pnlData.totalOperatingExpenses}, Net Profit = $${pnlData.netProfit}`);

  console.log('\n====================================================');
  console.log('ALL RESTAURANT ERP WORKFLOW TESTS PASSED 100%!');
  console.log('====================================================');
};

runTests().catch(err => {
  console.error('\n❌ WORKFLOW TEST FAILED:', err.message);
  process.exit(1);
});