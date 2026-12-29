// The four sample documents (fictional businesses). `saved` is the exact data printed on each one,
// shown only when the live AI reader is not available, and always labelled as a saved result.
export const SAMPLES = [
  {
    id: 'grocery-karachi', label: 'Grocery receipt', place: 'Karachi · PKR', file: '/samples/grocery-karachi.jpg', thumb: '/samples/grocery-karachi-thumb.jpg',
    saved: {
      document_type: 'receipt', vendor_name: 'AL-NOOR MART', vendor_address: 'Gulshan-e-Iqbal, Block 13-D, Karachi', vendor_tax_id: 'NTN 3328190-7', invoice_number: '004817',
      date: '2026-11-12', currency: 'PKR', category: 'Groceries', payment_method: 'Cash',
      line_items: [
        { description: 'Basmati Rice 5kg', quantity: 1, unit_price: 1850, amount: 1850 },
        { description: 'Cooking Oil 1L', quantity: 2, unit_price: 310, amount: 620 },
        { description: 'Black Tea 450g', quantity: 1, unit_price: 980, amount: 980 },
        { description: 'Sugar 2kg', quantity: 1, unit_price: 420, amount: 420 },
        { description: 'Eggs (dozen)', quantity: 1, unit_price: 330, amount: 330 },
        { description: 'Fresh Milk 1L', quantity: 3, unit_price: 220, amount: 660 },
      ],
      subtotal: 4860, discount: null, tax_label: 'GST', tax_rate: 5, tax_amount: 243, service_charge: null, tip: null, total: 5103, language: 'English', notes: '',
    },
  },
  {
    id: 'restaurant-dubai', label: 'Restaurant bill', place: 'Dubai · AED', file: '/samples/restaurant-dubai.jpg', thumb: '/samples/restaurant-dubai-thumb.jpg',
    saved: {
      document_type: 'receipt', vendor_name: 'SAFFRON TABLE', vendor_address: 'Al Barsha 1, Dubai, UAE', vendor_tax_id: 'TRN 100234567800003', invoice_number: '',
      date: '2026-12-08', currency: 'AED', category: 'Dining', payment_method: 'Card (VISA ****4417)',
      line_items: [
        { description: 'Chicken Biryani', quantity: 2, unit_price: 42, amount: 84 },
        { description: 'Mutton Karahi', quantity: 1, unit_price: 68, amount: 68 },
        { description: 'Garlic Naan', quantity: 4, unit_price: 6, amount: 24 },
        { description: 'Mint Lemonade', quantity: 3, unit_price: 18, amount: 54 },
      ],
      subtotal: 230, discount: null, tax_label: 'VAT', tax_rate: 5, tax_amount: 11.5, service_charge: 23, tip: null, total: 264.5, language: 'English', notes: '',
    },
  },
  {
    id: 'invoice-design-studio', label: 'Service invoice', place: 'Karachi · USD', file: '/samples/invoice-design-studio.jpg', thumb: '/samples/invoice-design-studio-thumb.jpg',
    saved: {
      document_type: 'invoice', vendor_name: 'BLUECREST DESIGN STUDIO', vendor_address: '14 Harbour Road, Clifton, Karachi', vendor_tax_id: 'NTN 4471893-2', invoice_number: 'INV-2026-0418',
      date: '2026-12-15', currency: 'USD', category: 'Services', payment_method: 'Bank transfer',
      line_items: [
        { description: 'Logo design and brand mark', quantity: 1, unit_price: 450, amount: 450 },
        { description: 'Menu layout (2 pages)', quantity: 2, unit_price: 120, amount: 240 },
        { description: 'Social media starter kit', quantity: 1, unit_price: 310, amount: 310 },
      ],
      subtotal: 1000, discount: 50, tax_label: 'Sales tax', tax_rate: 8, tax_amount: 76, service_charge: null, tip: null, total: 1026, language: 'English', notes: '',
    },
  },
  {
    id: 'fuel-karachi', label: 'Fuel slip (has a mistake)', place: 'Karachi · PKR', file: '/samples/fuel-karachi.jpg', thumb: '/samples/fuel-karachi-thumb.jpg',
    saved: {
      document_type: 'receipt', vendor_name: 'CITY FUELS', vendor_address: 'Shahrah-e-Faisal, Karachi', vendor_tax_id: 'NTN 2209914-1', invoice_number: '88213',
      date: '2026-12-20', currency: 'PKR', category: 'Fuel & Transport', payment_method: 'Card (****9021)',
      line_items: [{ description: 'Super Petrol', quantity: 25.5, unit_price: 265.4, amount: 6767.7 }],
      subtotal: null, discount: null, tax_label: '', tax_rate: null, tax_amount: null, service_charge: null, tip: null, total: 6776.7, language: 'English', notes: '',
    },
  },
];
