const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const MenuCategory = require('../models/MenuCategory');
const MenuItem = require('../models/MenuItem');
const Ingredient = require('../models/Ingredient');
const Recipe = require('../models/Recipe');
const InventoryTransaction = require('../models/InventoryTransaction');
const Supplier = require('../models/Supplier');
const PurchaseOrder = require('../models/PurchaseOrder');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Expense = require('../models/Expense');
const Customer = require('../models/Customer');
const Employee = require('../models/Employee');
const Attendance = require('../models/Attendance');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');

const loadJson = (filename) => {
  return JSON.parse(fs.readFileSync(path.join(__dirname, 'data', filename), 'utf8'));
};

const seedDatabase = async () => {
  try {
    console.log('--- Seeding Restaurant ERP with Full Demo Dataset ---');

    // Wipe old data
    await Promise.all([
      User.deleteMany({}),
      Restaurant.deleteMany({}),
      Table.deleteMany({}),
      Reservation.deleteMany({}),
      MenuCategory.deleteMany({}),
      MenuItem.deleteMany({}),
      Ingredient.deleteMany({}),
      Recipe.deleteMany({}),
      InventoryTransaction.deleteMany({}),
      Supplier.deleteMany({}),
      PurchaseOrder.deleteMany({}),
      Order.deleteMany({}),
      Payment.deleteMany({}),
      Expense.deleteMany({}),
      Customer.deleteMany({}),
      Employee.deleteMany({}),
      Attendance.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({})
    ]);

    // 1. Restaurant Settings
    await Restaurant.create({
      name: 'The Grand Spice Restaurant & Lounge',
      logo: '🍽️',
      address: { street: '100 Gourmet Boulevard', city: 'San Francisco', state: 'CA', zip: '94103', country: 'USA' },
      phone: '+1 (415) 890-2345',
      email: 'contact@grandspice.com',
      gstNumber: 'TAX-US-987654321',
      currency: '$',
      taxPercentage: 5,
      openingTime: '10:00 AM',
      closingTime: '11:00 PM',
      invoicePrefix: 'INV',
      receiptFooterNote: 'Thank you for dining with us! Please visit again.'
    });

    // 2. Users
    const usersData = loadJson('users.json');
    const users = [];
    for (const u of usersData) {
      users.push(await User.create(u));
    }
    const [adminUser, managerUser, cashierUser, waiterUser, chefUser, invUser, acctUser, hrUser] = users;

    // 3. Tables
    const tables = await Table.insertMany(loadJson('tables.json'));
    const tableMap = {};
    tables.forEach(t => { tableMap[t.tableNumber] = t; });

    // 4. Suppliers
    const suppliers = await Supplier.insertMany(loadJson('suppliers.json'));
    const supplierMap = {};
    suppliers.forEach(s => { supplierMap[s.name] = s; });

    // 5. Ingredients
    const ingredientsRaw = loadJson('inventory.json');
    const ingredientsData = ingredientsRaw.map(i => ({
      ...i,
      supplierId: supplierMap[i.supplier] ? supplierMap[i.supplier]._id : null
    }));
    const ingredients = await Ingredient.insertMany(ingredientsData);
    const ingredientMap = {};
    ingredients.forEach(i => { ingredientMap[i.sku] = i; });

    // 6. Menu Categories & Items
    const menuRaw = loadJson('menu.json');
    const categories = await MenuCategory.insertMany(menuRaw.categories);
    const categoryMap = {};
    categories.forEach(c => { categoryMap[c.name] = c; });

    const menuItems = [];
    for (const item of menuRaw.items) {
      const createdItem = await MenuItem.create({
        name: item.name,
        categoryId: categoryMap[item.category]._id,
        description: item.description,
        price: item.price,
        isVegetarian: item.isVegetarian,
        preparationTime: item.preparationTime,
        imageUrl: item.imageUrl,
        spicyLevel: item.spicyLevel || 'Medium'
      });
      menuItems.push(createdItem);

      if (item.recipe && item.recipe.length > 0) {
        await Recipe.create({
          menuItemId: createdItem._id,
          ingredients: item.recipe.map(r => ({
            ingredientId: ingredientMap[r.sku]._id,
            quantity: r.quantity,
            unit: r.unit
          })),
          preparationInstructions: 'Freshly prepared upon order ticket arrival.'
        });
      }
    }
    const itemMap = {};
    menuItems.forEach(m => { itemMap[m.name] = m; });

    // 7. Customers
    const customers = await Customer.insertMany(loadJson('customers.json'));

    // 8. Reservations
    const todayStr = new Date().toISOString().split('T')[0];
    await Reservation.create([
      {
        reservationNumber: 'RES-2026-0001',
        customerName: customers[0].name,
        customerPhone: customers[0].phone,
        customerEmail: customers[0].email,
        guestCount: 4,
        tableId: tableMap['T-05']._id,
        reservationDate: todayStr,
        timeSlot: '19:30',
        specialRequests: 'Anniversary table by the window.',
        status: 'Confirmed'
      },
      {
        reservationNumber: 'RES-2026-0002',
        customerName: customers[3].name,
        customerPhone: customers[3].phone,
        customerEmail: customers[3].email,
        guestCount: 8,
        tableId: tableMap['VIP-02']._id,
        reservationDate: todayStr,
        timeSlot: '20:00',
        specialRequests: 'VIP dining experience.',
        status: 'Confirmed'
      }
    ]);

    // 9. Historical Orders & Payments
    const order1 = await Order.create({
      orderNumber: 'ORD-2026-00101',
      orderType: 'Dine-in',
      tableId: tableMap['T-01']._id,
      customerId: customers[0]._id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      waiterId: waiterUser._id,
      items: [
        { menuItemId: itemMap['Signature Butter Chicken']._id, name: 'Signature Butter Chicken', price: 18.99, quantity: 2, status: 'Served' },
        { menuItemId: itemMap['Garlic Butter Naan']._id, name: 'Garlic Butter Naan', price: 4.49, quantity: 4, status: 'Served' },
        { menuItemId: itemMap['Mango Lassi Royale']._id, name: 'Mango Lassi Royale', price: 5.99, quantity: 2, status: 'Served' }
      ],
      subtotal: 67.92,
      discountType: 'Percentage',
      discountValue: 10,
      discountAmount: 6.79,
      taxPercentage: 5,
      taxAmount: 3.06,
      grandTotal: 64.19,
      orderStatus: 'Completed',
      paymentStatus: 'Paid',
      stockDeducted: true
    });

    await Payment.create({
      invoiceNumber: 'INV-2026-00101',
      orderId: order1._id,
      cashierId: cashierUser._id,
      customerName: customers[0].name,
      subtotal: 67.92,
      discountAmount: 6.79,
      taxAmount: 3.06,
      grandTotal: 64.19,
      paymentMethod: 'Card',
      paymentStatus: 'Paid'
    });

    const order2 = await Order.create({
      orderNumber: 'ORD-2026-00102',
      orderType: 'Takeaway',
      customerId: customers[1]._id,
      customerName: customers[1].name,
      customerPhone: customers[1].phone,
      waiterId: cashierUser._id,
      items: [
        { menuItemId: itemMap['Hyderabadi Chicken Biryani']._id, name: 'Hyderabadi Chicken Biryani', price: 19.99, quantity: 2, status: 'Served' },
        { menuItemId: itemMap['Paneer Tikka Shashlik']._id, name: 'Paneer Tikka Shashlik', price: 13.99, quantity: 1, status: 'Served' },
        { menuItemId: itemMap['Warm Gulab Jamun with Pistachio']._id, name: 'Warm Gulab Jamun with Pistachio', price: 6.99, quantity: 2, status: 'Served' }
      ],
      subtotal: 67.95,
      discountType: 'Flat',
      discountValue: 5,
      discountAmount: 5.00,
      taxPercentage: 5,
      taxAmount: 3.15,
      grandTotal: 66.10,
      orderStatus: 'Completed',
      paymentStatus: 'Paid',
      stockDeducted: true
    });

    await Payment.create({
      invoiceNumber: 'INV-2026-00102',
      orderId: order2._id,
      cashierId: cashierUser._id,
      customerName: customers[1].name,
      subtotal: 67.95,
      discountAmount: 5.00,
      taxAmount: 3.15,
      grandTotal: 66.10,
      paymentMethod: 'UPI',
      paymentStatus: 'Paid'
    });

    // Active Live Order on Table T-02 (Preparing)
    const order3 = await Order.create({
      orderNumber: 'ORD-2026-00103',
      orderType: 'Dine-in',
      tableId: tableMap['T-02']._id,
      customerName: 'Marcus & Guests',
      customerPhone: '+1 415-555-9080',
      waiterId: waiterUser._id,
      items: [
        { menuItemId: itemMap['Signature Butter Chicken']._id, name: 'Signature Butter Chicken', price: 18.99, quantity: 1, status: 'Preparing' },
        { menuItemId: itemMap['Dal Makhani Heritage']._id, name: 'Dal Makhani Heritage', price: 14.99, quantity: 1, status: 'Preparing' },
        { menuItemId: itemMap['Garlic Butter Naan']._id, name: 'Garlic Butter Naan', price: 4.49, quantity: 3, status: 'Preparing' }
      ],
      subtotal: 47.45,
      discountType: 'Percentage',
      discountValue: 0,
      discountAmount: 0,
      taxPercentage: 5,
      taxAmount: 2.37,
      grandTotal: 49.82,
      orderStatus: 'Preparing',
      paymentStatus: 'Pending',
      kitchenNotes: 'Extra spicy on the Dal Makhani please.',
      stockDeducted: false
    });
    tableMap['T-02'].currentOrderId = order3._id;
    await tableMap['T-02'].save();

    // Active Live Order on Table T-04 (Ready)
    const order4 = await Order.create({
      orderNumber: 'ORD-2026-00104',
      orderType: 'Dine-in',
      tableId: tableMap['T-04']._id,
      customerName: customers[3].name,
      customerPhone: customers[3].phone,
      waiterId: waiterUser._id,
      items: [
        { menuItemId: itemMap['Hyderabadi Chicken Biryani']._id, name: 'Hyderabadi Chicken Biryani', price: 19.99, quantity: 3, status: 'Ready' },
        { menuItemId: itemMap['Mango Lassi Royale']._id, name: 'Mango Lassi Royale', price: 5.99, quantity: 3, status: 'Ready' }
      ],
      subtotal: 77.94,
      discountType: 'Percentage',
      discountValue: 0,
      discountAmount: 0,
      taxPercentage: 5,
      taxAmount: 3.90,
      grandTotal: 81.84,
      orderStatus: 'Ready',
      paymentStatus: 'Pending',
      kitchenNotes: 'VIP guest table.',
      stockDeducted: false
    });
    tableMap['T-04'].currentOrderId = order4._id;
    await tableMap['T-04'].save();

    // 10. Purchase Orders
    await PurchaseOrder.create({
      poNumber: 'PO-2026-0001',
      supplierId: supplierMap['Prime Cut Meats & Poultry']._id,
      items: [{ ingredientId: ingredientMap['ING-CHIK-01']._id, quantity: 25, unitPrice: 6.5, total: 162.50 }],
      subtotal: 162.50,
      tax: 0,
      grandTotal: 162.50,
      status: 'Received',
      actualDeliveryDate: new Date(),
      createdBy: invUser._id
    });

    await PurchaseOrder.create({
      poNumber: 'PO-2026-0002',
      supplierId: supplierMap['Golden Valley Dairy']._id,
      items: [
        { ingredientId: ingredientMap['ING-PAN-01']._id, quantity: 15, unitPrice: 5.0, total: 75.00 },
        { ingredientId: ingredientMap['ING-CREM-01']._id, quantity: 10, unitPrice: 4.2, total: 42.00 }
      ],
      subtotal: 117.00,
      tax: 0,
      grandTotal: 117.00,
      status: 'Ordered',
      expectedDeliveryDate: new Date(Date.now() + 86400000),
      createdBy: invUser._id
    });

    // 11. Expenses
    const expensesRaw = loadJson('expenses.json');
    for (const exp of expensesRaw) {
      await Expense.create({
        ...exp,
        date: new Date(),
        recordedBy: acctUser._id
      });
    }

    // 12. Employees & Attendance
    const employeesRaw = loadJson('employees.json');
    const employees = [];
    for (let i = 0; i < employeesRaw.length; i++) {
      const emp = await Employee.create({
        ...employeesRaw[i],
        userAccount: users[i]._id
      });
      employees.push(emp);
    }

    const attendanceRecords = employees.map(emp => ({
      employeeId: emp._id,
      date: todayStr,
      checkInTime: '08:55 AM',
      checkOutTime: '',
      workingHours: 0,
      status: 'Present'
    }));
    await Attendance.insertMany(attendanceRecords);

    // 13. Notifications
    await Notification.create([
      { title: 'Low Stock Alert', message: 'Mango Pulp Puree (ING-MANG-01) is down to 3.5 l (Min: 5 l).', type: 'LOW_STOCK', link: '/inventory' },
      { title: 'Low Stock Alert', message: 'Tea Leaves Darjeeling (ING-TEA-01) is down to 2.8 kg (Min: 4 kg).', type: 'LOW_STOCK', link: '/inventory' },
      { title: 'Upcoming Reservation', message: 'Reservation RES-2026-0001 for Dr. James Anderson tonight at 19:30.', type: 'NEW_RESERVATION', link: '/reservations' },
      { title: 'Kitchen Order Ready', message: 'Order ORD-2026-00104 on Table T-04 is ready to be served.', type: 'NEW_ORDER', link: '/orders' }
    ]);

    // 14. Audit Logs
    await AuditLog.create([
      { userName: 'Alexander Wright', userRole: 'Super Admin', action: 'SYSTEM_INIT', entity: 'System', details: { note: 'Restaurant ERP system initialized with complete operational dataset.' } },
      { userName: 'Marcus Chen', userRole: 'Cashier', action: 'PAYMENT_RECEIVED', entity: 'Payment', entityId: 'INV-2026-00101', details: { amount: 64.19, method: 'Card' } },
      { userName: 'Sophia Miller', userRole: 'Waiter', action: 'ORDER_CREATE', entity: 'Order', entityId: 'ORD-2026-00103', details: { table: 'T-02', total: 49.82 } }
    ]);

    console.log('--- RESTAURANT ERP DATABASE SEEDED SUCCESSFULLY ---');
    return true;
  } catch (error) {
    console.error('Seeding error:', error);
    throw error;
  }
};

module.exports = seedDatabase;

if (require.main === module) {
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB().then(async () => {
    await seedDatabase();
    await disconnectDB();
    process.exit(0);
  }).catch(err => {
    console.error(err);
    process.exit(1);
  });
}