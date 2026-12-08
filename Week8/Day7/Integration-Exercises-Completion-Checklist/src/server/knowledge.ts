export interface OrderRecord {
  order_id: string;
  owner_id: string;
  status: 'processing' | 'shipped' | 'delivered';
  carrier: string;
  tracking_number: string | null;
  shipped_date: string | null;
  estimated_delivery: string;
  delivered_date: string | null;
  items: string[];
  notes: string;
}

export interface PolicyDocument {
  source_id: string;
  title: string;
  section: string;
  keywords: string[];
  text: string;
}

export const DEMO_USER_ID = 'usr_ibrahim';

export const DEMO_ORDERS: OrderRecord[] = [
  {
    order_id: 'A104',
    owner_id: DEMO_USER_ID,
    status: 'shipped',
    carrier: 'Northstar Parcel',
    tracking_number: 'NS-904812',
    shipped_date: 'Nov 15, 2026',
    estimated_delivery: 'Nov 18, 2026',
    delivered_date: null,
    items: ['Wireless Ergonomic Keyboard', 'USB-C Multiport Hub'],
    notes: 'Package departed regional sorting hub on Nov 15, 2026 and is currently in transit.',
  },
  {
    order_id: 'A112',
    owner_id: DEMO_USER_ID,
    status: 'processing',
    carrier: 'Northstar Parcel',
    tracking_number: null,
    shipped_date: null,
    estimated_delivery: 'Nov 22, 2026',
    delivered_date: null,
    items: ['Noise-Cancelling Headphones'],
    notes: 'Order confirmed and queued for warehouse fulfillment.',
  },
  {
    order_id: 'A205',
    owner_id: DEMO_USER_ID,
    status: 'delivered',
    carrier: 'Northstar Parcel',
    tracking_number: 'NS-771204',
    shipped_date: 'Nov 07, 2026',
    estimated_delivery: 'Nov 10, 2026',
    delivered_date: 'Nov 10, 2026',
    items: ['Architectural Desk Lamp'],
    notes: 'Delivered to front reception on Nov 10, 2026.',
  },
  {
    order_id: 'A407',
    owner_id: 'usr_other_991',
    status: 'shipped',
    carrier: 'Northstar Parcel',
    tracking_number: 'NS-551908',
    shipped_date: 'Nov 14, 2026',
    estimated_delivery: 'Nov 19, 2026',
    delivered_date: null,
    items: ['Private Account Hardware'],
    notes: 'Belongs to another customer account; must never be exposed to usr_ibrahim.',
  },
];

export const POLICY_DOCUMENTS: PolicyDocument[] = [
  {
    source_id: 'POL-SHIP-01',
    title: 'Shipping Policy',
    section: 'Delivery Times',
    keywords: ['shipping', 'ship', 'delivery', 'transit', 'time', 'days', 'estimate', 'arrives'],
    text: 'Orders are typically delivered within 2–5 business days after shipment. Once an order enters shipped status, tracking updates appear within 24 hours.',
  },
  {
    source_id: 'POL-DELAY-02',
    title: 'Shipping Policy',
    section: 'Delivery-Delay Policy',
    keywords: ['delay', 'late', 'overdue', 'missed', 'past', 'reimbursement', 'trace', 'arrives'],
    text: 'If an order arrives late or passes its estimated delivery date by more than 24 hours, contact support to open a carrier trace. Delays exceeding 5 business days past the estimate qualify for shipping-fee reimbursement or a replacement shipment.',
  },
  {
    source_id: 'POL-SUPP-03',
    title: 'Support Policy',
    section: 'Contacting Support',
    keywords: ['contact', 'support', 'include', 'information', 'help', 'email', 'ticket', 'verify'],
    text: 'When contacting support about an order or delivery delay, include your order ID (such as A104), the email address used at checkout, and a brief description of the delivery or tracking issue so our team can verify ownership and open a carrier trace.',
  },
  {
    source_id: 'POL-RET-04',
    title: 'Returns Policy',
    section: 'Return Window',
    keywords: ['return', 'refund', 'exchange', 'window', '14', 'days', 'damaged'],
    text: 'You can request a return or exchange within 14 days after delivery for unused items in original packaging. Defective or damaged items qualify for prepaid return shipping.',
  },
];
