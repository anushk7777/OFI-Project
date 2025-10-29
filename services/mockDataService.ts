import { Order, DeliveryPerformance, Route, CostBreakdown, MergedData } from '../types';

const SEGMENTS: Order['segment'][] = ['Consumer', 'Corporate', 'Home Office'];
const PRIORITIES: Order['priority'][] = ['High', 'Medium', 'Low', 'Critical'];
const CATEGORIES: Order['category'][] = ['Furniture', 'Office Supplies', 'Technology'];
const CARRIERS: DeliveryPerformance['carrier'][] = ['Carrier A', 'Carrier B', 'Carrier C'];
const CITIES = ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'];

const getRandom = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
const getRandomInt = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;
const getRandomDate = (start: Date, end: Date): Date => new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));

const generateOrders = (count: number): Order[] => {
  const orders: Order[] = [];
  for (let i = 0; i < count; i++) {
    const origin = getRandom(CITIES);
    const destination = getRandom(CITIES.filter(c => c !== origin));
    orders.push({
      orderId: `ORD-${1000 + i}`,
      date: getRandomDate(new Date(2023, 0, 1), new Date()),
      segment: getRandom(SEGMENTS),
      priority: getRandom(PRIORITIES),
      category: getRandom(CATEGORIES),
      orderValue: getRandomInt(50, 5000),
      origin: origin,
      destination: destination,
      specialHandling: Math.random() > 0.8,
    });
  }
  return orders;
};

const generateDeliveryPerformance = (orderId: string, orderDate: Date): DeliveryPerformance => {
  const promisedDate = new Date(orderDate);
  promisedDate.setDate(promisedDate.getDate() + getRandomInt(2, 7));

  const delay = getRandomInt(-1, 3); // -1 for early, 0 for on-time, >0 for delayed days
  const actualDeliveryDate = new Date(promisedDate);
  actualDeliveryDate.setDate(actualDeliveryDate.getDate() + delay);
  
  let deliveryStatus: DeliveryPerformance['deliveryStatus'] = 'On-Time';
  if (delay < 0) deliveryStatus = 'Early';
  else if (delay > 0) deliveryStatus = 'Delayed';
  if (Math.random() > 0.98) deliveryStatus = 'Cancelled';
  
  return {
    orderId,
    carrier: getRandom(CARRIERS),
    promisedDate,
    actualDeliveryDate,
    deliveryStatus,
    qualityIssues: deliveryStatus === 'Cancelled' ? true : Math.random() > 0.9,
    rating: getRandomInt(1, 5),
    deliveryCost: getRandomInt(20, 150),
  };
};

const generateRoute = (orderId: string): Route => ({
  orderId,
  distance: getRandomInt(50, 1000),
  fuelUse: getRandomInt(5, 100),
  tolls: Math.random() > 0.5 ? getRandomInt(5, 25) : 0,
  trafficDelays: getRandomInt(0, 120),
  weatherImpact: getRandom(['None', 'Light', 'Moderate', 'Heavy']),
});

const generateCostBreakdown = (orderId: string, deliveryCost: number): CostBreakdown => {
    const fuel = deliveryCost * (getRandomInt(20, 40) / 100);
    const labor = deliveryCost * (getRandomInt(30, 50) / 100);
    const maintenance = deliveryCost * (getRandomInt(5, 15) / 100);
    const packaging = deliveryCost * (getRandomInt(5, 10) / 100);
    const rest = deliveryCost - (fuel + labor + maintenance + packaging);
    const insurance = rest * 0.3;
    const techFees = rest * 0.4;
    const overhead = rest * 0.3;
  return {
    orderId,
    fuel,
    labor,
    maintenance,
    insurance,
    packaging,
    techFees,
    overhead,
  };
};

// Simulate incomplete data by dropping some records
const SOME_ORDERS_COUNT = 150;

let cachedData: MergedData[] | null = null;

export const getMergedLogisticsData = (): MergedData[] => {
    if (cachedData) {
        return cachedData;
    }

    const orders = generateOrders(200);
    const mergedData: MergedData[] = [];

    for(let i = 0; i < SOME_ORDERS_COUNT; i++) {
        const order = orders[i];
        if (order) {
            const delivery = generateDeliveryPerformance(order.orderId, order.date);
            const route = generateRoute(order.orderId);
            const cost = generateCostBreakdown(order.orderId, delivery.deliveryCost);
            
            mergedData.push({
                ...order,
                delivery,
                route,
                cost,
            });
        }
    }
    cachedData = mergedData;
    return mergedData;
};