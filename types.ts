
export interface PurchaseItem {
  name: string;
  price: number;
  quantity: number;
  productId?: string;
  costPrice?: number;
}

export interface Purchase {
  id: string;
  date: string;
  items: PurchaseItem[];
  totalAmount: number;
  subtotal?: number;
  discount?: number;
  discountType?: 'percent' | 'fixed';
  summary: string;
  amountPaid?: number;
  amountDue?: number;
  paymentStatus?: 'paid' | 'partial' | 'credit';
  paymentMethod?: 'cash' | 'online';
  
  // Clinical Visit Data
  complaints?: string; // Symptoms
  diagnosis?: string;  // Clinical Finding
  advice?: string;     // Doctor's Advice
}

export interface Measurement {
    date: string;
    height: number;
    weight: number;
    bmi: number;
    notes?: string;
}

export interface DietPlan {
    id: string;
    date: string;
    goal: string;
    type: 'Veg' | 'Non-Veg' | 'Vegan' | 'Eggetarian';
    content: string;
}

export interface Prescription {
    id: string;
    date: string;
    medicines: string;
    notes?: string;
}

export interface GalleryItem {
    id: string;
    date: string;
    url: string;
    type: 'Before' | 'After' | 'General';
    notes?: string;
}

export interface LabReport {
    id: string;
    date: string;
    summary: string;
    items: {
        testName: string;
        result: string;
        units: string;
        referenceRange: string;
        status: 'Normal' | 'High' | 'Low' | 'Critical';
    }[];
    originalImageUrl?: string;
}

export interface Lead {
  name: string;
  address: string;
  phone?: string;
  website?: string;
  rating?: number;
}

export interface Customer {
  id: string;
  name: string;
  phoneNumber: string;
  birthday?: string;
  anniversary?: string;
  purchases: Purchase[];
  notes?: string;
  loyaltyPoints?: number;
  joinedDate?: string;
  totalDebt?: number;
  likes?: string[];
  dislikes?: string[];
  behavior?: string;
  
  age?: string;
  gender?: 'Male' | 'Female' | 'Other';
  medicalHistory?: string;
  
  measurements?: Measurement[];
  dietPlans?: DietPlan[];
  prescriptions?: Prescription[];
  gallery?: GalleryItem[];
  labReports?: LabReport[];
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  sku: string;
  category: string;
  lowStockThreshold?: number;
  barcode?: string;
  costPrice?: number;
  supplierId?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  quantityChange: number;
  reason: 'sale' | 'restock' | 'correction' | 'return' | 'import';
  note?: string;
  date: string;
}

export interface OfferSuggestion {
  title: string;
  message: string;
  type: 'discount' | 'new_arrival' | 'bundle' | 'event' | 'reminder' | 'care' | 'followup' | 'tip' | 'other';
}

export type PlanType = 'SILVER' | 'GOLD' | 'PLATINUM';
export type DurationType = 'MONTHLY' | 'HALF_YEARLY' | 'YEARLY';

export interface Subscription {
  plan: PlanType;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface PlanDefinition {
    name: string;
    price: string;
    features: ViewState[];
}

export interface AppSettings {
  shopName: string;
  currencySymbol: string;
  shopAddress?: string;
  shopPhone?: string;
  taxNumber?: string;
  shopLogo?: string;
  invoiceFooter?: string;
  upiId?: string;
  businessType?: string;
  measurementUnit?: 'Metric' | 'Imperial';
  subscription: Subscription;
  planConfig: Record<PlanType, PlanDefinition>;
}

export interface AppState {
  customers: Customer[];
  products: Product[];
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  amount: number;
  description: string;
  recordedBy: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address?: string;
  notes?: string;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  assignedTo: string;
  assignedToName: string;
  createdBy: string;
  createdByName: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  createdAt: string;
}

export enum ViewState {
  DASHBOARD = 'DASHBOARD',
  CONSULTATION = 'CONSULTATION',
  POS = 'POS',
  INVENTORY = 'INVENTORY',
  CUSTOMERS = 'CUSTOMERS',
  SCAN_BILL = 'SCAN_BILL',
  OFFER_MAKER = 'OFFER_MAKER',
  REVIEW_MANAGER = 'REVIEW_MANAGER',
  REPORTS = 'REPORTS',
  SETTINGS = 'SETTINGS',
  STAFF = 'STAFF',
  EXPENSES = 'EXPENSES',
  SUPPLIERS = 'SUPPLIERS',
  TASKS = 'TASKS',
  MARKETING = 'MARKETING',
  GUIDE = 'GUIDE',
  SUPER_ADMIN = 'SUPER_ADMIN'
}

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  MANAGER = 'MANAGER',
  DOCTOR = 'DOCTOR',
  PHARMACIST = 'PHARMACIST',
  RECEPTIONIST = 'RECEPTIONIST'
}

export interface User {
  id: string;
  username: string;
  password: string;
  name: string;
  role: UserRole;
  permissions: ViewState[];
}

export interface TimeLog {
  id: string;
  userId: string;
  userName: string;
  checkIn: string;
  checkOut?: string;
}
