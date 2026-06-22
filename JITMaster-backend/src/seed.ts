import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Connection } from 'mongoose';
import { getConnectionToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Role, PurchaseRequestStatus, PurchaseOrderStatus, StockTransactionType, NotificationType } from './common/enums';

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const connection = app.get<Connection>(getConnectionToken());
  const db = connection.db!;

  console.log('\n🌱 Starting JITMaster Database Seeder (Sri Lankan Supermarket)...\n');

  const collections = ['users', 'categories', 'products', 'suppliers', 'stocktransactions', 'purchaserequests', 'purchaseorders', 'reorderrules', 'reordersuggestions', 'notifications', 'demandrecords', 'sales', 'salereturns'];
  for (const col of collections) { try { await db.collection(col).drop(); } catch {} }
  console.log('✓ Cleared existing data\n');

  const hash = (pw: string) => bcrypt.hashSync(pw, 12);
  const oid = () => new (require('mongoose').Types.ObjectId)();
  const daysAgo = (d: number) => { const dt = new Date(); dt.setDate(dt.getDate() - d); return dt; };

  // ─── 1. USERS ───
  console.log('👤 Seeding Users...');
  const userIds = { admin1: oid(), admin2: oid(), stock1: oid(), stock2: oid(), po1: oid(), po2: oid(), sup1: oid(), sup2: oid(), sup3: oid(), cashier1: oid(), cashier2: oid() };

  const users = [
    { _id: userIds.admin1, firstName: 'Dinesh', lastName: 'Premalal', email: 'admin@jitmaster.com', password: hash('Admin@123'), phone: '0771234567', role: Role.ADMIN, department: 'Management', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: true, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.admin2, firstName: 'Chamalie', lastName: 'Ellepola', email: 'chamalie@jitmaster.com', password: hash('Admin@123'), phone: '0716678993', role: Role.ADMIN, department: 'Management', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: true, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.stock1, firstName: 'Kamal', lastName: 'Perera', email: 'stock@jitmaster.com', password: hash('Stock@123'), phone: '0779876543', role: Role.STOCK_MAINTAINER, department: 'Warehouse', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: true, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.stock2, firstName: 'Sunil', lastName: 'Fernando', email: 'sunil@jitmaster.com', password: hash('Stock@123'), phone: '0712345678', role: Role.STOCK_MAINTAINER, department: 'Warehouse', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: true, emailNotifications: false, smsNotifications: false } },
    { _id: userIds.po1, firstName: 'Nimal', lastName: 'Silva', email: 'purchasing@jitmaster.com', password: hash('Purchase@123'), phone: '0781122334', role: Role.PURCHASING_OFFICER, department: 'Procurement', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: true, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.po2, firstName: 'Amara', lastName: 'Jayawardena', email: 'amara@jitmaster.com', password: hash('Purchase@123'), phone: '0769988776', role: Role.PURCHASING_OFFICER, department: 'Procurement', isActive: true, notificationPreferences: { lowStockAlerts: false, stockOutAlerts: true, approvalNotifications: true, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.sup1, firstName: 'Ruwan', lastName: 'Bandara', email: 'supplier@jitmaster.com', password: hash('Supplier@123'), phone: '0114567890', role: Role.SUPPLIER, department: 'External', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: false, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.sup2, firstName: 'Priya', lastName: 'Kumari', email: 'priya@ceylonfresh.lk', password: hash('Supplier@123'), phone: '0112233445', role: Role.SUPPLIER, department: 'External', isActive: true, notificationPreferences: { lowStockAlerts: true, stockOutAlerts: true, approvalNotifications: false, emailNotifications: true, smsNotifications: false } },
    { _id: userIds.sup3, firstName: 'Ashan', lastName: 'Rathnayake', email: 'ashan@lankafoods.lk', password: hash('Supplier@123'), phone: '0115566778', role: Role.SUPPLIER, department: 'External', isActive: true, notificationPreferences: { lowStockAlerts: false, stockOutAlerts: false, approvalNotifications: false, emailNotifications: false, smsNotifications: false } },
    { _id: userIds.cashier1, firstName: 'Malini', lastName: 'Dissanayake', email: 'cashier@jitmaster.com', password: hash('Cashier@123'), phone: '0776655443', role: 'cashier' as any, department: 'Counter', isActive: true, notificationPreferences: { lowStockAlerts: false, stockOutAlerts: false, approvalNotifications: false, emailNotifications: false, smsNotifications: false } },
    { _id: userIds.cashier2, firstName: 'Tharushi', lastName: 'Wijeratne', email: 'tharushi@jitmaster.com', password: hash('Cashier@123'), phone: '0771122338', role: 'cashier' as any, department: 'Counter', isActive: true, notificationPreferences: { lowStockAlerts: false, stockOutAlerts: false, approvalNotifications: false, emailNotifications: false, smsNotifications: false } },
  ];
  await db.collection('users').insertMany(users);
  console.log(`  ✓ ${users.length} users created`);

  // ─── 2. CATEGORIES ───
  console.log('📂 Seeding Categories...');
  const categories = [
    { name: 'Rice & Grains', description: 'Rice varieties, lentils, and grains', isActive: true },
    { name: 'Spices & Condiments', description: 'Sri Lankan spices, curry powders, and pastes', isActive: true },
    { name: 'Vegetables', description: 'Fresh vegetables', isActive: true },
    { name: 'Fruits', description: 'Fresh and dried fruits', isActive: true },
    { name: 'Dairy & Eggs', description: 'Milk, curd, yoghurt, butter, cheese, eggs', isActive: true },
    { name: 'Beverages', description: 'Tea, coffee, soft drinks, juices', isActive: true },
    { name: 'Snacks & Biscuits', description: 'Chips, biscuits, crackers, sweets', isActive: true },
    { name: 'Canned & Packaged', description: 'Canned fish, sauces, noodles, coconut milk', isActive: true },
    { name: 'Personal Care', description: 'Soap, shampoo, toothpaste, hygiene products', isActive: true },
    { name: 'Household', description: 'Cleaning supplies, detergent, tissue', isActive: true },
    { name: 'Bakery', description: 'Bread, buns, cakes', isActive: true },
    { name: 'Meat & Seafood', description: 'Chicken, fish, seafood', isActive: true },
    { name: 'Oils & Coconut', description: 'Coconut oil, vegetable oil, coconut products', isActive: true },
  ];
  await db.collection('categories').insertMany(categories.map((c) => ({ ...c, createdAt: new Date(), updatedAt: new Date() })));
  console.log(`  ✓ ${categories.length} categories created`);

  // ─── 3. SUPPLIERS ───
  console.log('🚚 Seeding Suppliers...');
  const sIds = { ceylon: oid(), prima: oid(), lanka: oid(), fresh: oid(), clean: oid(), dairy: oid() };
  const suppliers = [
    { _id: sIds.ceylon, companyName: 'Ceylon Spice Traders', contactPerson: 'Ruwan Bandara', email: 'info@ceylonspice.lk', phone: '0112345678', address: { street: '45 Pettah Market', city: 'Colombo', state: 'Western', postalCode: '01100', country: 'Sri Lanka' }, rating: 5, paymentTerms: 'Net 30', leadTimeDays: 3, status: 'active', notes: 'Premium spice supplier. Direct from plantations.', productsSupplied: [] },
    { _id: sIds.prima, companyName: 'Prima Lanka Distributors', contactPerson: 'Saman Wijesinghe', email: 'orders@primalanka.lk', phone: '0119876543', address: { street: '12 Industrial Zone', city: 'Kaduwela', state: 'Western', postalCode: '10640', country: 'Sri Lanka' }, rating: 4, paymentTerms: 'Net 15', leadTimeDays: 2, status: 'active', notes: 'Flour, rice, packaged goods distributor.', productsSupplied: [] },
    { _id: sIds.lanka, companyName: 'Lanka Fresh Produce', contactPerson: 'Ashan Rathnayake', email: 'fresh@lankafoods.lk', phone: '0114455667', address: { street: '78 Dambulla Wholesale Market', city: 'Dambulla', state: 'Central', postalCode: '21100', country: 'Sri Lanka' }, rating: 4, paymentTerms: 'COD', leadTimeDays: 1, status: 'active', notes: 'Daily fresh vegetables and fruits from Dambulla.', productsSupplied: [] },
    { _id: sIds.fresh, companyName: 'Ceylon Fresh Dairy', contactPerson: 'Priya Kumari', email: 'dairy@ceylonfresh.lk', phone: '0116677889', address: { street: '23 Kandy Road', city: 'Kundasale', state: 'Central', postalCode: '20168', country: 'Sri Lanka' }, rating: 5, paymentTerms: 'Net 7', leadTimeDays: 1, status: 'active', notes: 'Fresh milk, curd, yoghurt supplier.', productsSupplied: [] },
    { _id: sIds.clean, companyName: 'CleanPro Lanka', contactPerson: 'Anura Wijeratne', email: 'sales@cleanpro.lk', phone: '0118899001', address: { street: '56 High Level Road', city: 'Nugegoda', state: 'Western', postalCode: '10250', country: 'Sri Lanka' }, rating: 3, paymentTerms: 'Net 30', leadTimeDays: 5, status: 'active', notes: 'Household and cleaning products.', productsSupplied: [] },
    { _id: sIds.dairy, companyName: 'Elephant House Distributors', contactPerson: 'Nalaka Perera', email: 'dist@elephanthouse.lk', phone: '0112233441', address: { street: '89 Baseline Road', city: 'Colombo', state: 'Western', postalCode: '00900', country: 'Sri Lanka' }, rating: 4, paymentTerms: 'Net 15', leadTimeDays: 2, status: 'active', notes: 'Beverages, ice cream, snacks distributor.', productsSupplied: [] },
  ];
  await db.collection('suppliers').insertMany(suppliers.map((s) => ({ ...s, createdAt: new Date(), updatedAt: new Date() })));
  console.log(`  ✓ ${suppliers.length} suppliers created`);

  // ─── 4. PRODUCTS (50 items) ───
  console.log('📦 Seeding Products...');
  const pIds: any = {};
  const year = 2026;

  const productsData = [
    // Rice & Grains
    { name: 'Samba Rice', sku: 'RG-SAM-001', category: 'Rice & Grains', unit: 'kg', unitPrice: 220, currentQuantity: 500, reorderLevel: 100, reorderQuantity: 300, supplierId: sIds.prima, location: 'Aisle 1 - Shelf A', soldByWeight: true },
    { name: 'Nadu Rice', sku: 'RG-NAD-002', category: 'Rice & Grains', unit: 'kg', unitPrice: 190, currentQuantity: 400, reorderLevel: 80, reorderQuantity: 250, supplierId: sIds.prima, location: 'Aisle 1 - Shelf A', soldByWeight: true },
    { name: 'Keeri Samba Rice (5kg pack)', sku: 'RG-KSB-003', category: 'Rice & Grains', unit: 'packs', unitPrice: 1250, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 40, supplierId: sIds.prima, location: 'Aisle 1 - Shelf B', soldByWeight: false },
    { name: 'Red Rice (Rathu Kekulu)', sku: 'RG-RED-004', category: 'Rice & Grains', unit: 'kg', unitPrice: 280, currentQuantity: 200, reorderLevel: 50, reorderQuantity: 150, supplierId: sIds.prima, location: 'Aisle 1 - Shelf A', soldByWeight: true },
    { name: 'Mysoor Dhal', sku: 'RG-DHL-005', category: 'Rice & Grains', unit: 'kg', unitPrice: 480, currentQuantity: 150, reorderLevel: 30, reorderQuantity: 100, supplierId: sIds.prima, location: 'Aisle 1 - Shelf C', soldByWeight: true },
    { name: 'Green Gram (Mung)', sku: 'RG-MNG-006', category: 'Rice & Grains', unit: 'kg', unitPrice: 520, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 50, supplierId: sIds.prima, location: 'Aisle 1 - Shelf C', soldByWeight: true },

    // Spices & Condiments
    { name: 'Turmeric Powder', sku: 'SP-TRM-001', category: 'Spices & Condiments', unit: 'kg', unitPrice: 1200, currentQuantity: 30, reorderLevel: 8, reorderQuantity: 20, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf A', soldByWeight: true },
    { name: 'Chilli Powder', sku: 'SP-CHL-002', category: 'Spices & Condiments', unit: 'kg', unitPrice: 1500, currentQuantity: 25, reorderLevel: 8, reorderQuantity: 15, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf A', soldByWeight: true },
    { name: 'Curry Powder (Unroasted)', sku: 'SP-CRU-003', category: 'Spices & Condiments', unit: 'kg', unitPrice: 1800, currentQuantity: 20, reorderLevel: 5, reorderQuantity: 15, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf A', soldByWeight: true },
    { name: 'Black Pepper Whole', sku: 'SP-BPW-004', category: 'Spices & Condiments', unit: 'kg', unitPrice: 3500, currentQuantity: 10, reorderLevel: 3, reorderQuantity: 8, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf B', soldByWeight: true },
    { name: 'Cinnamon Sticks (Kurundu)', sku: 'SP-CIN-005', category: 'Spices & Condiments', unit: 'kg', unitPrice: 4200, currentQuantity: 8, reorderLevel: 2, reorderQuantity: 5, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf B', soldByWeight: true },
    { name: 'MA\'s Roasted Curry Powder 100g', sku: 'SP-MAS-006', category: 'Spices & Condiments', unit: 'pcs', unitPrice: 180, currentQuantity: 100, reorderLevel: 25, reorderQuantity: 50, supplierId: sIds.ceylon, location: 'Aisle 2 - Shelf C', soldByWeight: false },

    // Vegetables (loose/weighted)
    { name: 'Big Onion (Loku Lunu)', sku: 'VG-BON-001', category: 'Vegetables', unit: 'kg', unitPrice: 350, currentQuantity: 120, reorderLevel: 30, reorderQuantity: 80, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Red Onion (Rathu Lunu)', sku: 'VG-RON-002', category: 'Vegetables', unit: 'kg', unitPrice: 420, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 60, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Potatoes', sku: 'VG-POT-003', category: 'Vegetables', unit: 'kg', unitPrice: 280, currentQuantity: 150, reorderLevel: 40, reorderQuantity: 100, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Tomatoes', sku: 'VG-TOM-004', category: 'Vegetables', unit: 'kg', unitPrice: 320, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 40, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Green Chilli', sku: 'VG-GCH-005', category: 'Vegetables', unit: 'kg', unitPrice: 580, currentQuantity: 25, reorderLevel: 8, reorderQuantity: 20, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Carrots', sku: 'VG-CRT-006', category: 'Vegetables', unit: 'kg', unitPrice: 260, currentQuantity: 50, reorderLevel: 15, reorderQuantity: 30, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Beans (Bonchi)', sku: 'VG-BNS-007', category: 'Vegetables', unit: 'kg', unitPrice: 340, currentQuantity: 35, reorderLevel: 10, reorderQuantity: 25, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },

    // Fruits
    { name: 'Bananas - Ambul Kesel', sku: 'FR-ABK-001', category: 'Fruits', unit: 'kg', unitPrice: 280, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 50, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Papaya', sku: 'FR-PAP-002', category: 'Fruits', unit: 'kg', unitPrice: 180, currentQuantity: 40, reorderLevel: 10, reorderQuantity: 30, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },
    { name: 'Pineapple', sku: 'FR-PIN-003', category: 'Fruits', unit: 'pcs', unitPrice: 350, currentQuantity: 25, reorderLevel: 8, reorderQuantity: 15, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: false },
    { name: 'Watermelon', sku: 'FR-WMN-004', category: 'Fruits', unit: 'kg', unitPrice: 120, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 40, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },

    // Dairy & Eggs
    { name: 'Fresh Milk 1L (Highland)', sku: 'DA-MLK-001', category: 'Dairy & Eggs', unit: 'pcs', unitPrice: 290, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 50, supplierId: sIds.fresh, location: 'Chilled Section', soldByWeight: false },
    { name: 'Curd 400g (Meegoda)', sku: 'DA-CRD-002', category: 'Dairy & Eggs', unit: 'pcs', unitPrice: 180, currentQuantity: 50, reorderLevel: 15, reorderQuantity: 30, supplierId: sIds.fresh, location: 'Chilled Section', soldByWeight: false },
    { name: 'Eggs (10 pack)', sku: 'DA-EGG-003', category: 'Dairy & Eggs', unit: 'packs', unitPrice: 480, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 40, supplierId: sIds.fresh, location: 'Chilled Section', soldByWeight: false },
    { name: 'Butter 200g (Anchor)', sku: 'DA-BTR-004', category: 'Dairy & Eggs', unit: 'pcs', unitPrice: 650, currentQuantity: 30, reorderLevel: 8, reorderQuantity: 20, supplierId: sIds.fresh, location: 'Chilled Section', soldByWeight: false },

    // Beverages
    { name: 'Ceylon Tea (Dilmah 100 bags)', sku: 'BV-TEA-001', category: 'Beverages', unit: 'pcs', unitPrice: 680, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 30, supplierId: sIds.dairy, location: 'Aisle 3 - Shelf A', soldByWeight: false },
    { name: 'Nescafe Classic 100g', sku: 'BV-COF-002', category: 'Beverages', unit: 'pcs', unitPrice: 890, currentQuantity: 40, reorderLevel: 10, reorderQuantity: 25, supplierId: sIds.dairy, location: 'Aisle 3 - Shelf A', soldByWeight: false },
    { name: 'Elephant House Cream Soda 1.5L', sku: 'BV-CRS-003', category: 'Beverages', unit: 'pcs', unitPrice: 250, currentQuantity: 100, reorderLevel: 25, reorderQuantity: 60, supplierId: sIds.dairy, location: 'Aisle 3 - Shelf B', soldByWeight: false },
    { name: 'Elephant House Ginger Beer 1.5L', sku: 'BV-GBR-004', category: 'Beverages', unit: 'pcs', unitPrice: 250, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 50, supplierId: sIds.dairy, location: 'Aisle 3 - Shelf B', soldByWeight: false },

    // Snacks & Biscuits
    { name: 'Munchee Lemon Puff', sku: 'SN-LPF-001', category: 'Snacks & Biscuits', unit: 'pcs', unitPrice: 120, currentQuantity: 120, reorderLevel: 30, reorderQuantity: 60, supplierId: sIds.dairy, location: 'Aisle 4 - Shelf A', soldByWeight: false },
    { name: 'Munchee Cream Cracker', sku: 'SN-CCR-002', category: 'Snacks & Biscuits', unit: 'pcs', unitPrice: 250, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 40, supplierId: sIds.dairy, location: 'Aisle 4 - Shelf A', soldByWeight: false },
    { name: 'Tipi Tip Chips 100g', sku: 'SN-TIP-003', category: 'Snacks & Biscuits', unit: 'pcs', unitPrice: 150, currentQuantity: 100, reorderLevel: 25, reorderQuantity: 50, supplierId: sIds.dairy, location: 'Aisle 4 - Shelf B', soldByWeight: false },

    // Canned & Packaged
    { name: 'Canned Tuna (Delmege)', sku: 'CP-TNA-001', category: 'Canned & Packaged', unit: 'pcs', unitPrice: 420, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 40, supplierId: sIds.prima, location: 'Aisle 5 - Shelf A', soldByWeight: false },
    { name: 'Maggi Noodles 2 Minute', sku: 'CP-NDL-002', category: 'Canned & Packaged', unit: 'pcs', unitPrice: 70, currentQuantity: 200, reorderLevel: 50, reorderQuantity: 100, supplierId: sIds.prima, location: 'Aisle 5 - Shelf B', soldByWeight: false },
    { name: 'Coconut Milk 400ml (Aroy-D)', sku: 'CP-CNM-003', category: 'Canned & Packaged', unit: 'pcs', unitPrice: 380, currentQuantity: 50, reorderLevel: 12, reorderQuantity: 30, supplierId: sIds.prima, location: 'Aisle 5 - Shelf A', soldByWeight: false },
    { name: 'Soya Sauce 200ml (Kikkoman)', sku: 'CP-SOY-004', category: 'Canned & Packaged', unit: 'pcs', unitPrice: 350, currentQuantity: 35, reorderLevel: 10, reorderQuantity: 20, supplierId: sIds.prima, location: 'Aisle 5 - Shelf C', soldByWeight: false },

    // Oils & Coconut
    { name: 'Coconut Oil 750ml', sku: 'OC-COL-001', category: 'Oils & Coconut', unit: 'pcs', unitPrice: 720, currentQuantity: 50, reorderLevel: 12, reorderQuantity: 30, supplierId: sIds.ceylon, location: 'Aisle 6 - Shelf A', soldByWeight: false },
    { name: 'Sunflower Oil 1L (Fortune)', sku: 'OC-SFL-002', category: 'Oils & Coconut', unit: 'pcs', unitPrice: 680, currentQuantity: 40, reorderLevel: 10, reorderQuantity: 25, supplierId: sIds.prima, location: 'Aisle 6 - Shelf A', soldByWeight: false },
    { name: 'Desiccated Coconut 250g', sku: 'OC-DCC-003', category: 'Oils & Coconut', unit: 'pcs', unitPrice: 280, currentQuantity: 45, reorderLevel: 10, reorderQuantity: 25, supplierId: sIds.ceylon, location: 'Aisle 6 - Shelf B', soldByWeight: false },
    { name: 'Scraped Coconut (Fresh)', sku: 'OC-SCR-004', category: 'Oils & Coconut', unit: 'kg', unitPrice: 450, currentQuantity: 20, reorderLevel: 5, reorderQuantity: 15, supplierId: sIds.lanka, location: 'Fresh Section', soldByWeight: true },

    // Meat & Seafood
    { name: 'Chicken Breast (Skinless)', sku: 'MS-CHB-001', category: 'Meat & Seafood', unit: 'kg', unitPrice: 1350, currentQuantity: 40, reorderLevel: 10, reorderQuantity: 25, supplierId: sIds.lanka, location: 'Chilled Section', soldByWeight: true },
    { name: 'Whole Chicken', sku: 'MS-WCH-002', category: 'Meat & Seafood', unit: 'kg', unitPrice: 1100, currentQuantity: 30, reorderLevel: 8, reorderQuantity: 20, supplierId: sIds.lanka, location: 'Chilled Section', soldByWeight: true },
    { name: 'Dried Fish (Karawala)', sku: 'MS-DRF-003', category: 'Meat & Seafood', unit: 'kg', unitPrice: 2200, currentQuantity: 15, reorderLevel: 5, reorderQuantity: 10, supplierId: sIds.ceylon, location: 'Aisle 7', soldByWeight: true },

    // Personal Care
    { name: 'Sunlight Soap Bar', sku: 'PC-SLB-001', category: 'Personal Care', unit: 'pcs', unitPrice: 95, currentQuantity: 150, reorderLevel: 40, reorderQuantity: 80, supplierId: sIds.clean, location: 'Aisle 8 - Shelf A', soldByWeight: false },
    { name: 'Signal Toothpaste 120g', sku: 'PC-STP-002', category: 'Personal Care', unit: 'pcs', unitPrice: 280, currentQuantity: 80, reorderLevel: 20, reorderQuantity: 40, supplierId: sIds.clean, location: 'Aisle 8 - Shelf B', soldByWeight: false },
    { name: 'Sunsilk Shampoo 180ml', sku: 'PC-SSH-003', category: 'Personal Care', unit: 'pcs', unitPrice: 420, currentQuantity: 50, reorderLevel: 12, reorderQuantity: 25, supplierId: sIds.clean, location: 'Aisle 8 - Shelf B', soldByWeight: false },

    // Household
    { name: 'Surf Excel Detergent 1kg', sku: 'HH-SRF-001', category: 'Household', unit: 'pcs', unitPrice: 480, currentQuantity: 60, reorderLevel: 15, reorderQuantity: 30, supplierId: sIds.clean, location: 'Aisle 9 - Shelf A', soldByWeight: false },
    { name: 'Vim Dishwash Liquid 500ml', sku: 'HH-VIM-002', category: 'Household', unit: 'pcs', unitPrice: 350, currentQuantity: 45, reorderLevel: 12, reorderQuantity: 25, supplierId: sIds.clean, location: 'Aisle 9 - Shelf A', soldByWeight: false },
    { name: 'Tissue Paper Roll (4 pack)', sku: 'HH-TIS-003', category: 'Household', unit: 'packs', unitPrice: 380, currentQuantity: 70, reorderLevel: 20, reorderQuantity: 40, supplierId: sIds.clean, location: 'Aisle 9 - Shelf B', soldByWeight: false },

    // Bakery
    { name: 'Bread (Prima Sliced)', sku: 'BK-BRD-001', category: 'Bakery', unit: 'pcs', unitPrice: 120, currentQuantity: 40, reorderLevel: 10, reorderQuantity: 30, supplierId: sIds.prima, location: 'Bakery Section', soldByWeight: false },

    // Sugar & Flour
    { name: 'White Sugar', sku: 'RG-SGR-007', category: 'Rice & Grains', unit: 'kg', unitPrice: 250, currentQuantity: 0, reorderLevel: 50, reorderQuantity: 150, supplierId: sIds.prima, location: 'Aisle 1 - Shelf D', soldByWeight: true },
    { name: 'Wheat Flour 1kg (Prima)', sku: 'RG-FLR-008', category: 'Rice & Grains', unit: 'pcs', unitPrice: 195, currentQuantity: 3, reorderLevel: 20, reorderQuantity: 50, supplierId: sIds.prima, location: 'Aisle 1 - Shelf D', soldByWeight: false },
  ];

  const products = productsData.map((p) => { const id = oid(); pIds[p.sku] = id; return { _id: id, ...p, isActive: true, tags: [], maxStockLevel: p.reorderQuantity * 3, description: '', barcode: '', imageUrl: '', createdBy: userIds.admin1, createdAt: new Date(), updatedAt: new Date() }; });
  await db.collection('products').insertMany(products);
  console.log(`  ✓ ${products.length} products created (${productsData.filter((p) => p.soldByWeight).length} sold by weight)`);

  // ─── 5. STOCK TRANSACTIONS ───
  console.log('📊 Seeding Stock Transactions...');
  const transactions: any[] = [];
  let siCount = 0, soCount = 0;

  const stockInEntries = [
    { sku: 'RG-SAM-001', qty: 500, days: 30, user: userIds.stock1, supplier: sIds.prima },
    { sku: 'RG-NAD-002', qty: 400, days: 28, user: userIds.stock1, supplier: sIds.prima },
    { sku: 'SP-TRM-001', qty: 30, days: 25, user: userIds.stock2, supplier: sIds.ceylon },
    { sku: 'SP-CHL-002', qty: 25, days: 25, user: userIds.stock2, supplier: sIds.ceylon },
    { sku: 'VG-BON-001', qty: 150, days: 5, user: userIds.stock1, supplier: sIds.lanka },
    { sku: 'VG-POT-003', qty: 200, days: 4, user: userIds.stock1, supplier: sIds.lanka },
    { sku: 'DA-MLK-001', qty: 100, days: 3, user: userIds.stock2, supplier: sIds.fresh },
    { sku: 'BV-TEA-001', qty: 60, days: 20, user: userIds.stock1, supplier: sIds.dairy },
    { sku: 'SN-LPF-001', qty: 120, days: 15, user: userIds.stock2, supplier: sIds.dairy },
    { sku: 'CP-TNA-001', qty: 80, days: 18, user: userIds.stock1, supplier: sIds.prima },
    { sku: 'OC-COL-001', qty: 50, days: 22, user: userIds.stock2, supplier: sIds.ceylon },
    { sku: 'MS-CHB-001', qty: 50, days: 2, user: userIds.stock1, supplier: sIds.lanka },
    { sku: 'PC-SLB-001', qty: 150, days: 12, user: userIds.stock2, supplier: sIds.clean },
    { sku: 'HH-SRF-001', qty: 60, days: 10, user: userIds.stock1, supplier: sIds.clean },
    { sku: 'RG-SGR-007', qty: 200, days: 35, user: userIds.stock2, supplier: sIds.prima },
    { sku: 'FR-ABK-001', qty: 100, days: 3, user: userIds.stock1, supplier: sIds.lanka },
  ];

  for (const e of stockInEntries) {
    siCount++;
    transactions.push({ type: StockTransactionType.STOCK_IN, productId: pIds[e.sku], quantity: e.qty, previousQuantity: 0, newQuantity: e.qty, referenceNumber: `SI-${year}-${String(siCount).padStart(4, '0')}`, supplierId: e.supplier, performedBy: e.user, date: daysAgo(e.days), remarks: 'Procurement', createdAt: daysAgo(e.days), updatedAt: daysAgo(e.days) });
  }

  const stockOutEntries = [
    { sku: 'VG-BON-001', qty: 30, days: 3, reason: 'customer-order', user: userIds.stock1 },
    { sku: 'VG-POT-003', qty: 50, days: 3, reason: 'customer-order', user: userIds.stock2 },
    { sku: 'DA-MLK-001', qty: 20, days: 2, reason: 'customer-order', user: userIds.stock1 },
    { sku: 'FR-ABK-001', qty: 20, days: 2, reason: 'customer-order', user: userIds.stock2 },
    { sku: 'RG-SGR-007', qty: 120, days: 20, reason: 'customer-order', user: userIds.stock1 },
    { sku: 'RG-SGR-007', qty: 80, days: 5, reason: 'customer-order', user: userIds.stock2 },
    { sku: 'MS-CHB-001', qty: 10, days: 1, reason: 'customer-order', user: userIds.stock1 },
    { sku: 'CP-NDL-002', qty: 30, days: 4, reason: 'customer-order', user: userIds.stock2 },
    { sku: 'SN-LPF-001', qty: 15, days: 3, reason: 'customer-order', user: userIds.stock1 },
  ];

  for (const e of stockOutEntries) {
    soCount++;
    transactions.push({ type: StockTransactionType.STOCK_OUT, productId: pIds[e.sku], quantity: e.qty, previousQuantity: e.qty + 10, newQuantity: 10, reason: e.reason, referenceNumber: `SO-${year}-${String(soCount).padStart(4, '0')}`, performedBy: e.user, date: daysAgo(e.days), createdAt: daysAgo(e.days), updatedAt: daysAgo(e.days) });
  }

  await db.collection('stocktransactions').insertMany(transactions);
  console.log(`  ✓ ${transactions.length} stock transactions (${siCount} in, ${soCount} out)`);

  // ─── 6. PURCHASE REQUESTS ───
  console.log('📝 Seeding Purchase Requests...');
  const prIds: any = {};
  const purchaseRequests = [
    { rn: 'PR-2026-0001', sku: 'RG-SGR-007', qty: 200, reason: 'White Sugar is completely out of stock. Customers complaining.', priority: 'urgent', status: PurchaseRequestStatus.APPROVED, by: userIds.stock1, reviewer: userIds.admin1, reviewNotes: 'Approved. Critical item.', days: 3 },
    { rn: 'PR-2026-0002', sku: 'RG-FLR-008', qty: 50, reason: 'Wheat flour stock critically low. Only 3 packs left.', priority: 'high', status: PurchaseRequestStatus.APPROVED, by: userIds.stock2, reviewer: userIds.admin1, reviewNotes: 'Approved.', days: 2 },
    { rn: 'PR-2026-0003', sku: 'VG-TOM-004', qty: 50, reason: 'Tomato stock running low for weekend rush.', priority: 'medium', status: PurchaseRequestStatus.PENDING, by: userIds.stock1, days: 1 },
    { rn: 'PR-2026-0004', sku: 'DA-EGG-003', qty: 40, reason: 'Monthly egg replenishment.', priority: 'medium', status: PurchaseRequestStatus.PENDING, by: userIds.po1, days: 1 },
    { rn: 'PR-2026-0005', sku: 'CP-NDL-002', qty: 100, reason: 'Maggi noodles selling fast. Restock needed.', priority: 'low', status: PurchaseRequestStatus.PENDING, by: userIds.stock2, days: 1 },
  ];

  for (const pr of purchaseRequests) {
    const id = oid(); prIds[pr.rn] = id;
    const product = products.find((p) => p.sku === pr.sku)!;
    await db.collection('purchaserequests').insertOne({ _id: id, requestNumber: pr.rn, productId: product._id, requestedQuantity: pr.qty, reason: pr.reason, priority: pr.priority, status: pr.status, requestedBy: pr.by, reviewedBy: pr.reviewer || undefined, reviewedAt: pr.reviewer ? daysAgo(pr.days - 1) : undefined, reviewNotes: pr.reviewNotes || undefined, estimatedCost: pr.qty * product.unitPrice, supplierId: product.supplierId, createdAt: daysAgo(pr.days), updatedAt: daysAgo(pr.days) });
  }
  console.log(`  ✓ ${purchaseRequests.length} purchase requests`);

  // ─── 7. PURCHASE ORDERS ───
  console.log('🛒 Seeding Purchase Orders...');
  const purchaseOrders = [
    { on: 'PO-2026-0001', supplier: sIds.prima, items: [{ sku: 'RG-SGR-007', qty: 200, price: 250 }, { sku: 'RG-FLR-008', qty: 50, price: 195 }], status: PurchaseOrderStatus.SHIPPED, prId: prIds['PR-2026-0001'], expectedDays: 3, by: userIds.po1, days: 2 },
    { on: 'PO-2026-0002', supplier: sIds.lanka, items: [{ sku: 'VG-BON-001', qty: 100, price: 300 }, { sku: 'VG-POT-003', qty: 100, price: 240 }, { sku: 'VG-TOM-004', qty: 50, price: 280 }], status: PurchaseOrderStatus.CONFIRMED, by: userIds.po1, days: 1 },
    { on: 'PO-2026-0003', supplier: sIds.dairy, items: [{ sku: 'BV-CRS-003', qty: 60, price: 220 }, { sku: 'BV-GBR-004', qty: 50, price: 220 }], status: PurchaseOrderStatus.DRAFT, by: userIds.po2, days: 1 },
  ];

  for (const po of purchaseOrders) {
    const items = po.items.map((i) => ({ productId: pIds[i.sku], quantity: i.qty, unitPrice: i.price, totalPrice: i.qty * i.price }));
    const totalAmount = items.reduce((s, i) => s + i.totalPrice, 0);
    await db.collection('purchaseorders').insertOne({ orderNumber: po.on, supplierId: po.supplier, items, totalAmount, status: po.status, purchaseRequestId: po.prId || undefined, expectedDeliveryDate: po.expectedDays ? daysAgo(-po.expectedDays) : undefined, notes: undefined, createdBy: po.by, approvedBy: po.status !== PurchaseOrderStatus.DRAFT ? userIds.admin1 : undefined, createdAt: daysAgo(po.days), updatedAt: daysAgo(po.days) });
  }
  console.log(`  ✓ ${purchaseOrders.length} purchase orders`);

  // ─── 8. REORDER RULES ───
  console.log('⚡ Seeding Reorder Rules...');
  const reorderRules = [
    { sku: 'RG-SAM-001', min: 50, point: 100, qty: 300, lead: 2, auto: true, supplier: sIds.prima },
    { sku: 'RG-SGR-007', min: 20, point: 50, qty: 150, lead: 2, auto: true, supplier: sIds.prima },
    { sku: 'RG-DHL-005', min: 10, point: 30, qty: 100, lead: 3, auto: false, supplier: sIds.prima },
    { sku: 'VG-BON-001', min: 15, point: 30, qty: 80, lead: 1, auto: true, supplier: sIds.lanka },
    { sku: 'DA-MLK-001', min: 10, point: 20, qty: 50, lead: 1, auto: true, supplier: sIds.fresh },
    { sku: 'CP-TNA-001', min: 8, point: 20, qty: 40, lead: 3, auto: false, supplier: sIds.prima },
    { sku: 'PC-SLB-001', min: 15, point: 40, qty: 80, lead: 5, auto: false, supplier: sIds.clean },
    { sku: 'MS-CHB-001', min: 5, point: 10, qty: 25, lead: 1, auto: true, supplier: sIds.lanka },
  ];

  for (const r of reorderRules) {
    await db.collection('reorderrules').insertOne({ productId: pIds[r.sku], minStockLevel: r.min, reorderPoint: r.point, reorderQuantity: r.qty, leadTimeDays: r.lead, autoCreatePurchaseRequest: r.auto, preferredSupplierId: r.supplier, isActive: true, lastCheckedAt: new Date(), createdAt: new Date(), updatedAt: new Date() });
  }
  console.log(`  ✓ ${reorderRules.length} reorder rules`);

  // ─── 9. REORDER SUGGESTIONS ───
  console.log('💡 Seeding Reorder Suggestions...');
  const suggestions = [
    { sku: 'RG-SGR-007', current: 0, point: 50, suggested: 150, priority: 'critical', supplier: sIds.prima, cost: 150 * 250 },
    { sku: 'RG-FLR-008', current: 3, point: 20, suggested: 50, priority: 'high', supplier: sIds.prima, cost: 50 * 195 },
  ];
  for (const s of suggestions) {
    await db.collection('reordersuggestions').insertOne({ productId: pIds[s.sku], currentQuantity: s.current, reorderPoint: s.point, suggestedQuantity: s.suggested, suggestedSupplierId: s.supplier, estimatedCost: s.cost, priority: s.priority, status: 'pending', createdAt: new Date(), updatedAt: new Date() });
  }
  console.log(`  ✓ ${suggestions.length} reorder suggestions`);

  // ─── 10. DEMAND RECORDS ───
  console.log('📈 Seeding Demand Records...');
  const demandRecords: any[] = [];
  for (const e of stockOutEntries) {
    const date = daysAgo(e.days);
    const product = products.find((p) => p.sku === e.sku);
    demandRecords.push({ productId: pIds[e.sku], quantity: e.qty, date, dayOfWeek: date.getDay(), weekOfYear: Math.ceil((date.getTime() - new Date(date.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000)), month: date.getMonth() + 1, year: date.getFullYear(), hour: 9 + Math.floor(Math.random() * 8), category: product?.category || '', createdAt: date, updatedAt: date });
  }
  await db.collection('demandrecords').insertMany(demandRecords);
  console.log(`  ✓ ${demandRecords.length} demand records`);

  // ─── 11. NOTIFICATIONS ───
  console.log('🔔 Seeding Notifications...');
  const notifications = [
    { type: NotificationType.OUT_OF_STOCK, title: 'Out of Stock!', message: 'White Sugar is now out of stock', recipientId: userIds.admin1, priority: 'high', isRead: false, days: 3 },
    { type: NotificationType.LOW_STOCK, title: 'Low Stock Alert', message: 'Wheat Flour 1kg only 3 packs remaining (reorder at 20)', recipientId: userIds.admin1, priority: 'high', isRead: false, days: 2 },
    { type: NotificationType.PURCHASE_REQUEST_CREATED, title: 'New Purchase Request', message: 'Purchase request PR-2026-0003 created by Kamal Perera', recipientId: userIds.admin1, priority: 'medium', isRead: false, days: 1 },
    { type: NotificationType.PURCHASE_REQUEST_APPROVED, title: 'Request Approved', message: 'Your purchase request PR-2026-0001 has been approved', recipientId: userIds.stock1, priority: 'medium', isRead: true, readAt: daysAgo(2), days: 3 },
    { type: NotificationType.REORDER_SUGGESTION, title: 'Reorder Suggestion', message: 'White Sugar needs urgent restocking (current: 0)', recipientId: userIds.admin1, priority: 'high', isRead: false, days: 2 },
    { type: NotificationType.SYSTEM, title: 'Welcome to JITMaster', message: 'Your Sri Lankan supermarket inventory system is ready.', recipientId: userIds.admin1, priority: 'low', isRead: true, readAt: daysAgo(25), days: 30 },
  ];
  for (const n of notifications) {
    await db.collection('notifications').insertOne({ ...n, createdAt: daysAgo(n.days), updatedAt: daysAgo(n.days) });
  }
  console.log(`  ✓ ${notifications.length} notifications`);

  // ─── SUMMARY ───
  console.log('\n' + '═'.repeat(50));
  console.log('🎉 SEED COMPLETED SUCCESSFULLY!');
  console.log('═'.repeat(50));
  console.log(`
📊 Data Summary:
  👤 Users:              ${users.length} (2 Admin, 2 Stock, 2 Purchasing, 3 Supplier, 2 Cashier)
  📂 Categories:         ${categories.length}
  📦 Products:           ${products.length} (${productsData.filter((p) => p.soldByWeight).length} sold by weight)
  🚚 Suppliers:          ${suppliers.length}
  📊 Transactions:       ${transactions.length}
  📝 Purchase Requests:  ${purchaseRequests.length}
  🛒 Purchase Orders:    ${purchaseOrders.length}
  ⚡ Reorder Rules:      ${reorderRules.length}
  💡 Suggestions:        ${suggestions.length}
  📈 Demand Records:     ${demandRecords.length}
  🔔 Notifications:      ${notifications.length}

🔐 Login Credentials:
  Admin:       admin@jitmaster.com / Admin@123
  Stock:       stock@jitmaster.com / Stock@123
  Purchasing:  purchasing@jitmaster.com / Purchase@123
  Supplier:    supplier@jitmaster.com / Supplier@123
  Cashier:     cashier@jitmaster.com / Cashier@123

⚠️ Notable Test Scenarios:
  • White Sugar (RG-SGR-007) is OUT OF STOCK
  • Wheat Flour (RG-FLR-008) has only 3 left (reorder at 20)
  • 3 pending purchase requests need admin approval
  • PO-2026-0001 is shipped - ready to receive
  • Weight-based items: Rice, Dhal, Spices, Vegetables, Fruits, Chicken, Fish
  `);

  await app.close();
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1); });
