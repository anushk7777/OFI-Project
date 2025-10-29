
export interface Order {
  orderId: string;
  date: Date;
  segment: 'Consumer' | 'Corporate' | 'Home Office';
  priority: 'High' | 'Medium' | 'Low' | 'Critical';
  category: 'Furniture' | 'Office Supplies' | 'Technology';
  orderValue: number;
  origin: string;
  destination: string;
  specialHandling: boolean;
}

export interface DeliveryPerformance {
  orderId: string;
  carrier: 'Carrier A' | 'Carrier B' | 'Carrier C';
  promisedDate: Date;
  actualDeliveryDate: Date;
  deliveryStatus: 'On-Time' | 'Delayed' | 'Early' | 'Cancelled';
  qualityIssues: boolean;
  rating: number; // 1-5
  deliveryCost: number;
}

export interface Route {
  orderId: string;
  distance: number; // in km
  fuelUse: number; // in liters
  tolls: number;
  trafficDelays: number; // in minutes
  weatherImpact: 'None' | 'Light' | 'Moderate' | 'Heavy';
}

export interface Vehicle {
  vehicleId: string;
  type: 'Van' | 'Truck' | 'Motorcycle';
  capacity: number; // in kg
  fuelEfficiency: number; // km per liter
  currentLocation: string;
  age: number; // in years
  co2PerKm: number; // in grams
}

export interface Warehouse {
  warehouseId: string;
  productCategory: 'Furniture' | 'Office Supplies' | 'Technology';
  stockLevel: number;
  reorderLevel: number;
  storageCost: number; // per month
  lastRestocked: Date;
}

export interface CustomerFeedback {
  orderId: string;
  rating: number; // 1-5
  feedbackText: string;
  likelihoodToRecommend: number; // 1-10
  issueCategory: 'Delivery' | 'Product' | 'Service' | 'None';
  feedbackDate: Date;
}

export interface CostBreakdown {
  orderId: string;
  fuel: number;
  labor: number;
  maintenance: number;
  insurance: number;
  packaging: number;
  techFees: number;
  overhead: number;
}

export interface MergedData extends Order {
  delivery: DeliveryPerformance;
  route: Route;
  cost: CostBreakdown;
}
