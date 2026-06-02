
import { Customer, Purchase, AppSettings, Product, Expense, Supplier, Task, User, UserRole, TimeLog, ViewState, Measurement, PlanType, PlanDefinition } from '../types';

const SETTINGS_KEY = 'clinic_os_settings_v1';
const USERS_KEY = 'clinic_os_users_v1';

// Helper to get Server Config
export const getServerConfig = () => {
    const settings = localStorage.getItem(SETTINGS_KEY);
    if (!settings) return { url: null, token: null };
    const parsed = JSON.parse(settings);
    return { 
        url: parsed.serverUrl, 
        token: parsed.syncToken // Secure token for Hostinger API
    };
};

// Generic Server Request Wrapper with Error Handling
async function apiRequest(path: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', data?: any) {
    const { url, token } = getServerConfig();
    if (!url) return null;

    try {
        const response = await fetch(`${url.replace(/\/$/, '')}${path}`, {
            method,
            headers: { 
                'Content-Type': 'application/json',
                'X-Sync-Token': token || '' // Simple security header
            },
            body: data ? JSON.stringify(data) : undefined,
        });
        
        if (!response.ok) {
            if (response.status === 401) throw new Error("Sync Unauthorized. Check Token.");
            return null;
        }
        return await response.json();
    } catch (e) {
        console.error("Sync Error:", e);
        return null;
    }
}

// --- GLOBAL SYNC ---
export const syncWithServer = async (): Promise<boolean> => {
    const { url } = getServerConfig();
    if (!url) return true;

    const remoteCustomers = await apiRequest('/customers', 'GET');
    const remoteProducts = await apiRequest('/products', 'GET');
    
    if (remoteCustomers === null || remoteProducts === null) {
        console.warn("Sync failed: Server unreachable or unauthorized.");
        return false;
    }

    localStorage.setItem('local_db_customers', JSON.stringify(remoteCustomers));
    localStorage.setItem('local_db_products', JSON.stringify(remoteProducts));
    return true;
};

// --- CUSTOMERS ---
export const getCustomers = (): Customer[] => {
    const data = localStorage.getItem('local_db_customers');
    return data ? JSON.parse(data) : [];
};

export const getDailyRepeatCustomers = (): { customer: Customer, frequency: number }[] => {
    const customers = getCustomers();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return customers
        .map(c => {
            const recentVisits = c.purchases.filter(p => p.date && new Date(p.date) >= sevenDaysAgo);
            return { customer: c, frequency: recentVisits.length };
        })
        .filter(item => item.frequency >= 2)
        .sort((a, b) => b.frequency - a.frequency);
};

export const saveCustomers = async (customers: Customer[]) => {
    localStorage.setItem('local_db_customers', JSON.stringify(customers));
    const success = await apiRequest('/customers', 'POST', customers);
    if (success === null && getServerConfig().url) {
        console.error("Cloud backup failed. Data saved locally only.");
    }
};

export const addCustomer = async (customer: Customer) => {
    const customers = getCustomers();
    customers.push(customer);
    await saveCustomers(customers);
};

export const updateCustomer = async (updated: Customer) => {
    const customers = getCustomers();
    const idx = customers.findIndex(c => c.id === updated.id);
    if (idx > -1) {
        customers[idx] = updated;
        await saveCustomers(customers);
    }
};

export const addPurchaseToCustomer = async (customerId: string, purchase: Purchase) => {
    const customers = getCustomers();
    const idx = customers.findIndex(c => c.id === customerId);
    if (idx > -1) {
        customers[idx].purchases.push(purchase);
        if (purchase.amountDue) {
            customers[idx].totalDebt = (customers[idx].totalDebt || 0) + purchase.amountDue;
        }
        await saveCustomers(customers);
    }
};

export const addMeasurement = async (customerId: string, measurement: Measurement) => {
    const customers = getCustomers();
    const idx = customers.findIndex(c => c.id === customerId);
    if (idx > -1) {
        if (!customers[idx].measurements) customers[idx].measurements = [];
        customers[idx].measurements!.push(measurement);
        await saveCustomers(customers);
    }
};

export const updateLoyaltyPoints = async (customerId: string, points: number) => {
    const customers = getCustomers();
    const idx = customers.findIndex(c => c.id === customerId);
    if (idx > -1) {
        customers[idx].loyaltyPoints = points;
        await saveCustomers(customers);
    }
};

// --- PRODUCTS ---
export const getProducts = (): Product[] => {
    const data = localStorage.getItem('local_db_products');
    return data ? JSON.parse(data) : [];
};

export const saveProducts = async (products: Product[]) => {
    localStorage.setItem('local_db_products', JSON.stringify(products));
    await apiRequest('/products', 'POST', products);
};

export const addProductsBulk = async (newProducts: Product[]) => {
    const products = getProducts();
    const updated = [...products, ...newProducts];
    await saveProducts(updated);
};

export const addProduct = async (product: Product) => {
    const products = getProducts();
    products.push(product);
    await saveProducts(products);
};

export const updateProduct = async (product: Product) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === product.id);
    if (idx > -1) {
        products[idx] = product;
        await saveProducts(products);
    }
};

export const deleteProduct = async (id: string) => {
    const products = getProducts();
    const updated = products.filter(p => p.id !== id);
    await saveProducts(updated);
};

export const updateStock = async (productId: string, quantityChange: number) => {
    const products = getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx > -1) {
        products[idx].stock = Math.max(0, (products[idx].stock || 0) + quantityChange);
        await saveProducts(products);
    }
};

// --- OTHER ENTITIES ---
export const getExpenses = (): Expense[] => {
    const data = localStorage.getItem('local_db_expenses');
    return data ? JSON.parse(data) : [];
};

export const addExpense = async (expense: Expense) => {
    const expenses = getExpenses();
    expenses.push(expense);
    localStorage.setItem('local_db_expenses', JSON.stringify(expenses));
};

export const deleteExpense = async (id: string) => {
    const expenses = getExpenses();
    const updated = expenses.filter(e => e.id !== id);
    localStorage.setItem('local_db_expenses', JSON.stringify(updated));
};

export const getTasks = (): Task[] => {
    const data = localStorage.getItem('local_db_tasks');
    return data ? JSON.parse(data) : [];
};

export const addTask = async (task: Task) => {
    const tasks = getTasks();
    tasks.push(task);
    localStorage.setItem('local_db_tasks', JSON.stringify(tasks));
};

export const updateTask = async (task: Task) => {
    const tasks = getTasks();
    const idx = tasks.findIndex(t => t.id === task.id);
    if (idx > -1) {
        tasks[idx] = task;
        localStorage.setItem('local_db_tasks', JSON.stringify(tasks));
    }
};

export const deleteTask = async (id: string) => {
    const tasks = getTasks();
    const updated = tasks.filter(t => t.id !== id);
    localStorage.setItem('local_db_tasks', JSON.stringify(updated));
};

export const getSuppliers = (): Supplier[] => {
    const data = localStorage.getItem('local_db_suppliers');
    return data ? JSON.parse(data) : [];
};

export const addSupplier = async (supplier: Supplier) => {
    const suppliers = getSuppliers();
    suppliers.push(supplier);
    localStorage.setItem('local_db_suppliers', JSON.stringify(suppliers));
};

export const updateSupplier = async (supplier: Supplier) => {
    const suppliers = getSuppliers();
    const idx = suppliers.findIndex(s => s.id === supplier.id);
    if (idx > -1) {
        suppliers[idx] = supplier;
        localStorage.setItem('local_db_suppliers', JSON.stringify(suppliers));
    }
};

export const deleteSupplier = async (id: string) => {
    const suppliers = getSuppliers();
    const updated = suppliers.filter(s => s.id !== id);
    localStorage.setItem('local_db_suppliers', JSON.stringify(updated));
};

// --- SETTINGS & USERS ---
export const getSettings = (): AppSettings & { serverUrl?: string, syncToken?: string } => {
  const data = localStorage.getItem(SETTINGS_KEY);
  
  const defaultPlanConfig: Record<PlanType, PlanDefinition> = {
    SILVER: { name: 'Standard Clinic', price: '₹999/mo', features: [ViewState.DASHBOARD, ViewState.CUSTOMERS, ViewState.POS, ViewState.INVENTORY, ViewState.SETTINGS] },
    GOLD: { name: 'Advanced Practice', price: '₹1999/mo', features: [ViewState.DASHBOARD, ViewState.CUSTOMERS, ViewState.POS, ViewState.INVENTORY, ViewState.CONSULTATION, ViewState.SCAN_BILL, ViewState.TASKS, ViewState.SETTINGS] },
    PLATINUM: { name: 'Enterprise Hub', price: '₹2999/mo', features: Object.values(ViewState).filter(v => v !== ViewState.SUPER_ADMIN) }
  };

  if (!data) return {
    shopName: 'My Clinic',
    currencySymbol: '₹',
    businessType: 'General Clinic',
    subscription: { plan: 'PLATINUM', startDate: new Date().toISOString(), endDate: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString(), isActive: true },
    planConfig: defaultPlanConfig
  };

  const parsed = JSON.parse(data);
  if (!parsed.planConfig) parsed.planConfig = defaultPlanConfig;
  return parsed;
};

export const saveSettings = (settings: AppSettings & { serverUrl?: string, syncToken?: string }) => {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
};

export const getUsers = (): User[] => {
    const data = localStorage.getItem(USERS_KEY);
    if (!data) {
        const admin: User = { id: 'admin-001', username: 'admin', password: '1234', name: 'Super Admin', role: UserRole.SUPER_ADMIN, permissions: Object.values(ViewState) };
        localStorage.setItem(USERS_KEY, JSON.stringify([admin]));
        return [admin];
    }
    return JSON.parse(data);
};

export const addUser = (user: User) => {
    const users = getUsers();
    if (users.some(u => u.username === user.username)) throw new Error("Username already exists");
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const deleteUser = (id: string) => {
    const users = getUsers();
    const updated = users.filter(u => u.id !== id);
    localStorage.setItem(USERS_KEY, JSON.stringify(updated));
};

export const getTimeLogs = (): TimeLog[] => {
    const data = localStorage.getItem('local_db_timelogs');
    return data ? JSON.parse(data) : [];
};

export const logCheckIn = (user: User) => {};
export const logCheckOut = (userId: string) => {};

// Summary Helpers
export const getDailySalesSummary = () => {
    const customers = getCustomers();
    const today = new Date().toISOString().split('T')[0];
    let revenue = 0;
    let totalSales = 0;
    let itemsSold = 0;
    customers.forEach(c => {
        c.purchases.forEach(p => {
            if (p.date && p.date.startsWith(today)) {
                revenue += (p.totalAmount || 0);
                totalSales++;
                itemsSold += (p.items?.length || 0);
            }
        });
    });
    return { revenue, totalSales, itemsSold };
};

export const getInventorySummary = () => {
    const products = getProducts();
    const totalValue = products.reduce((acc, p) => acc + ((p.price || 0) * (p.stock || 0)), 0);
    const lowStockItems = products.filter(p => (p.stock || 0) <= (p.lowStockThreshold || 5)).length;
    return { totalValue, lowStockItems, totalItems: products.length };
};

export const getFinancialSummary = () => {
    const { revenue } = getDailySalesSummary();
    const expenses = getExpenses();
    const today = new Date().toISOString().split('T')[0];
    const dailyExpenses = expenses.filter(e => e.date && e.date.startsWith(today)).reduce((acc, e) => acc + (e.amount || 0), 0);
    const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    return { totalRevenue: revenue, totalExpenses, netProfit: revenue - dailyExpenses };
};

export const getDailySalesSummaryReport = () => [getDailySalesSummary()];
export const getUdhaarReport = () => getCustomers().filter(c => (c.totalDebt || 0) > 0);
export const getDailySalesDetailReport = () => {
    const today = new Date().toISOString().split('T')[0];
    return getCustomers().flatMap(c => c.purchases.filter(p => p.date && p.date.startsWith(today)));
};
export const getDailyStockReport = () => getProducts();
export const getLowStockReport = () => getProducts().filter(p => (p.stock || 0) <= (p.lowStockThreshold || 5));
export const getAllCustomersReport = () => getCustomers();
