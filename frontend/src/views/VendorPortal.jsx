import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  ShoppingCart,
  FileText,
  Plus,
  Minus,
  Trash2,
  Search,
  CheckCircle2,
  User,
  Phone,
  Truck
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { KPICard } from '../components/ui/KPICard';
import { DataTable } from '../components/ui/DataTable';
import { StatusBadge } from '../components/ui/StatusBadge';
import { ProductAPI, VendorEntryAPI } from '../services/api';
import { toast } from '../context/ToastContext';

const validateCustomerName = (val) => {
  if (!val || !val.trim()) return 'Customer / Fleet Name is required.';
  if (val.trim().length < 3) return 'Customer Name must be at least 3 characters.';
  if (!/^[a-zA-Z0-9\s.,\-&]+$/.test(val.trim())) return 'Customer Name contains invalid characters.';
  return '';
};

const validateCustomerPhone = (val) => {
  if (!val || !val.trim()) return 'Customer Mobile is required.';
  const clean = val.replace(/\D/g, '');
  const digits = clean.length === 12 && clean.startsWith('91') ? clean.slice(2) : clean;
  if (digits.length !== 10 || !/^[6-9]/.test(digits)) {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  return '';
};

const validateVehicleNo = (val) => {
  if (!val || !val.trim()) return 'Vehicle Registration Number is required.';
  const regex = /^([A-Za-z]{2}[\s-]?[0-9]{1,2}[\s-]?[A-Za-z]{0,3}[\s-]?[0-9]{4}|[0-9]{2}[\s-]?BH[\s-]?[0-9]{4}[\s-]?[A-Za-z]{1,2}|Counter Sale|Direct Counter Sale)$/i;
  if (!regex.test(val.trim())) {
    return 'Invalid format (e.g. OD05AX4892 or 22BH1234AA).';
  }
  return '';
};

export const VendorPortal = ({ authUser, activeTab: externalTab, onTabChange }) => {
  const [currentTab, setCurrentTab] = useState(() => {
    if (externalTab === 'vendor_sales') return 'vendor_sales';
    if (externalTab === 'vendor_history') return 'vendor_history';
    return 'vendor_purchase';
  });

  useEffect(() => {
    if (externalTab) {
      if (externalTab === 'vendor_sales') setCurrentTab('vendor_sales');
      else if (externalTab === 'vendor_history') setCurrentTab('vendor_history');
      else setCurrentTab('vendor_purchase');
    }
  }, [externalTab]);

  const handleTabSwitch = (tabId) => {
    setCurrentTab(tabId);
    onTabChange?.(tabId);
  };

  const [products, setProducts] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [sales, setSales] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Shared entry cart (reset when switching between purchase and sales)
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');

  // Purchase-only optional field
  const [supplierBillNo, setSupplierBillNo] = useState('');

  // Sales-only mandatory fields (same as Operator)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // History sub-tab
  const [historyMode, setHistoryMode] = useState('sales');

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, purList, saleList, invList] = await Promise.all([
        ProductAPI.getAll().catch(() => []),
        VendorEntryAPI.getPurchases().catch(() => []),
        VendorEntryAPI.getSales().catch(() => []),
        VendorEntryAPI.getInventory().catch(() => [])
      ]);
      setProducts((prods || []).filter(p => p.isActive !== false));
      setPurchases(Array.isArray(purList) ? purList : []);
      setSales(Array.isArray(saleList) ? saleList : []);
      setInventory(Array.isArray(invList) ? invList : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Flatten admin-created products into selectable item variants
  const itemOptions = useMemo(() => {
    const list = [];
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    products.forEach((p) => {
      const rawVariants = p.packOptions || p.packVariants || p.pack_variants || [];
      const variants = rawVariants.length > 0
        ? rawVariants
        : [{
            sku: p.sku || p.id,
            size: p.capacity || p.packSize || 'Standard',
            mrp: p.mrp || 0,
            distributorPrice: p.distributorPrice || p.mrp || 0
          }];

      variants.forEach((v) => {
        const skuVal = v.sku || p.sku || p.id;
        const packVal = v.size || v.pack_size || p.capacity || 'Standard';
        const mrpVal = Number(v.mrp ?? v.standard_mrp ?? p.mrp ?? 0);
        const defaultPrice = mrpVal;

        list.push({
          sku: skuVal,
          displaySku: uuidRegex.test(String(skuVal)) ? '' : String(skuVal),
          productName: p.name,
          packSize: packVal,
          category: p.category || 'DEF',
          gstRate: Number(v.gstRate ?? p.gstRate ?? p.gst_rate ?? 18),
          isGstInclusive: (v.isGstInclusive ?? p.isGstInclusive) !== undefined
            ? Boolean(v.isGstInclusive ?? p.isGstInclusive)
            : true,
          defaultPrice
        });
      });
    });

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter(item =>
      item.productName.toLowerCase().includes(q) ||
      (item.displaySku && item.displaySku.toLowerCase().includes(q)) ||
      item.packSize.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const inventoryBySku = useMemo(() => {
    const map = {};
    inventory.forEach((row) => {
      const entry = {
        purchased: Number(row.purchased_qty || 0),
        sold: Number(row.sold_qty || 0),
        available: Number(row.available_qty || 0)
      };
      if (row.sku) map[row.sku] = entry;
      if (row.variant_id && !map[row.variant_id]) map[row.variant_id] = entry;
      if (row.product_id && !map[row.product_id]) map[row.product_id] = entry;
    });
    return map;
  }, [inventory]);

  const addToCart = (item) => {
    if (currentTab === 'vendor_sales') {
      const avail = inventoryBySku[item.sku]?.available ?? 0;
      if (avail <= 0) {
        toast.warning(`No available stock for ${item.productName} (${item.packSize}). Record a Purchase Entry first.`);
        return;
      }
      const existing = cart.find(c => c.sku === item.sku);
      if (existing && (Number(existing.qty) || 0) >= avail) {
        toast.warning(`Only ${avail} unit(s) available in your stock for ${item.productName}.`);
        return;
      }
    }
    setCart((prev) => {
      const existing = prev.find(c => c.sku === item.sku);
      if (existing) {
        return prev.map(c => c.sku === item.sku ? { ...c, qty: (Number(c.qty) || 0) + 1 } : c);
      }
      return [...prev, { ...item, qty: 1, unitPrice: item.defaultPrice }];
    });
  };

  const updateCartQty = (sku, qty) => {
    if (qty <= 0) {
      setCart(prev => prev.filter(c => c.sku !== sku));
      return;
    }
    let nextQty = qty;
    if (currentTab === 'vendor_sales') {
      const avail = inventoryBySku[sku]?.available ?? 0;
      if (nextQty > avail) {
        toast.warning(`Cannot sell more than available stock (${avail}).`);
        nextQty = Math.max(1, avail);
      }
    }
    setCart(prev => prev.map(c => c.sku === sku ? { ...c, qty: nextQty } : c));
  };

  const handleQtyInput = (sku, raw) => {
    if (raw === '') {
      setCart(prev => prev.map(c => c.sku === sku ? { ...c, qty: '' } : c));
      return;
    }
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      let nextQty = Math.max(1, parsed);
      if (currentTab === 'vendor_sales') {
        const avail = inventoryBySku[sku]?.available ?? 0;
        if (avail > 0 && nextQty > avail) {
          toast.warning(`Only ${avail} unit(s) available in stock.`);
          nextQty = avail;
        }
      }
      setCart(prev => prev.map(c => c.sku === sku ? { ...c, qty: nextQty } : c));
    }
  };

  const handleQtyBlur = (sku) => {
    setCart(prev => prev.map(c => c.sku === sku && (c.qty === '' || Number(c.qty) < 1) ? { ...c, qty: 1 } : c));
  };

  const updateCartPrice = (sku, price) => {
    const num = Math.max(0, Number(price) || 0);
    setCart(prev => prev.map(c => c.sku === sku ? { ...c, unitPrice: num } : c));
  };

  const totals = useMemo(() => {
    let subtotal = 0;
    let taxable = 0;
    let gst = 0;
    let grand = 0;

    cart.forEach((item) => {
      const lineNet = item.unitPrice * (Number(item.qty) || 0);
      subtotal += lineNet;
      if (item.isGstInclusive) {
        const lineTaxable = lineNet / (1 + item.gstRate / 100);
        const lineGst = lineNet - lineTaxable;
        taxable += lineTaxable;
        gst += lineGst;
        grand += lineNet;
      } else {
        const lineGst = lineNet * (item.gstRate / 100);
        taxable += lineNet;
        gst += lineGst;
        grand += lineNet + lineGst;
      }
    });

    const grandTotal = Math.round(grand);
    const roundOff = Math.round((grandTotal - grand) * 100) / 100;

    return {
      subtotal: Math.round(subtotal * 100) / 100,
      taxable: Math.round(taxable * 100) / 100,
      cgst: Math.round((gst / 2) * 100) / 100,
      sgst: Math.round((gst / 2) * 100) / 100,
      roundOff,
      grandTotal
    };
  }, [cart]);

  const resetEntryForm = () => {
    setCart([]);
    setSupplierBillNo('');
    setCustomerName('');
    setCustomerPhone('');
    setVehicleNo('');
    setPaymentRef('');
    setNotes('');
    setFieldErrors({});
  };

  const handleSubmitPurchase = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error('Please add at least one item to record a purchase entry.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await VendorEntryAPI.createPurchase({
        vendor_user_id: authUser?.sub || authUser?.id,
        supplier_bill_no: supplierBillNo.trim() || null,
        payment_method: paymentMethod,
        payment_ref: paymentRef.trim() || null,
        notes: notes.trim() || null,
        items: cart.map(c => ({
          sku: c.sku,
          qty: Math.max(1, Number(c.qty) || 1),
          unit_price: c.unitPrice
        }))
      });
      toast.success(res.message || 'Purchase entry saved!');
      resetEntryForm();
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to record purchase entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSale = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      toast.error('Please add at least one item to record a sales entry.');
      return;
    }

    const errs = {
      customerName: validateCustomerName(customerName),
      customerPhone: validateCustomerPhone(customerPhone),
      vehicleNo: validateVehicleNo(vehicleNo)
    };
    setFieldErrors(errs);
    if (Object.values(errs).some(Boolean)) {
      toast.error('Please fill all mandatory customer and vehicle details.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await VendorEntryAPI.createSale({
        vendor_user_id: authUser?.sub || authUser?.id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        vehicle_number: vehicleNo.trim().toUpperCase(),
        payment_method: paymentMethod,
        payment_ref: paymentRef.trim() || null,
        notes: notes.trim() || null,
        items: cart.map(c => ({
          sku: c.sku,
          qty: Math.max(1, Number(c.qty) || 1),
          unit_price: c.unitPrice
        }))
      });
      toast.success(res.message || 'Sales entry saved!');
      resetEntryForm();
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to record sales entry.');
    } finally {
      setSubmitting(false);
    }
  };

  const isPurchase = currentTab === 'vendor_purchase';
  const isSales = currentTab === 'vendor_sales';

  const renderItemsList = (items) => {
    if (!Array.isArray(items) || items.length === 0) return '—';
    return (
      <ul style={{ margin: 0, paddingLeft: '16px', minWidth: '240px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {items.map((i, idx) => {
          const name = String(i.product_name || 'Item').trim();
          const pack = String(i.pack_size || '').trim();
          const showPack = pack && pack.toLowerCase() !== name.toLowerCase();
          return (
            <li key={idx} style={{ fontSize: '12px', lineHeight: 1.4, whiteSpace: 'nowrap' }}>
              {name}{showPack ? ` (${pack})` : ''} × <strong>{i.quantity}</strong>
            </li>
          );
        })}
      </ul>
    );
  };

  const purchaseColumns = [
    { key: 'purchase_number', accessor: 'purchase_number', header: 'Purchase #', render: (v) => <span style={{ fontWeight: 700 }}>{v}</span> },
    { key: 'supplier_bill_no', accessor: 'supplier_bill_no', header: 'Supplier Bill #', render: (v) => v || '—' },
    {
      key: 'items',
      accessor: 'items',
      header: 'Items',
      sortable: false,
      render: (items) => renderItemsList(items)
    },
    { key: 'payment_method', accessor: 'payment_method', header: 'Payment', render: (v) => <StatusBadge status={v || 'UPI'} variant="info" /> },
    { key: 'grand_total', accessor: 'grand_total', header: 'Total', render: (v) => <span style={{ fontWeight: 700 }}>₹{Number(v || 0).toLocaleString('en-IN')}</span> },
    { key: 'created_at', accessor: 'created_at', header: 'Date', render: (v) => v ? new Date(v).toLocaleString('en-IN') : '—' }
  ];

  const salesColumns = [
    { key: 'sale_number', accessor: 'sale_number', header: 'Sale #', render: (v) => <span style={{ fontWeight: 700 }}>{v}</span> },
    {
      key: 'customer_name',
      accessor: 'customer_name',
      header: 'Customer & Vehicle',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 700 }}>{row.customer_name}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
            {row.customer_phone} • {row.vehicle_number}
          </div>
        </div>
      )
    },
    {
      key: 'items',
      accessor: 'items',
      header: 'Items',
      sortable: false,
      render: (items) => renderItemsList(items)
    },
    { key: 'payment_method', accessor: 'payment_method', header: 'Payment', render: (v) => <StatusBadge status={v || 'UPI'} variant="success" /> },
    { key: 'grand_total', accessor: 'grand_total', header: 'Total', render: (v) => <span style={{ fontWeight: 700 }}>₹{Number(v || 0).toLocaleString('en-IN')}</span> },
    { key: 'created_at', accessor: 'created_at', header: 'Date', render: (v) => v ? new Date(v).toLocaleString('en-IN') : '—' }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <KPICard title="Total Purchases" value={purchases.length} icon={Package} iconBg="rgba(0, 143, 224, 0.14)" iconColor="#38BDF8" />
        <KPICard
          title="Purchase Value"
          value={`₹${purchases.reduce((s, p) => s + Number(p.grand_total || 0), 0).toLocaleString('en-IN')}`}
          icon={Package}
          iconBg="rgba(99, 102, 241, 0.14)"
          iconColor="#818CF8"
        />
        <KPICard title="Total Sales" value={sales.length} icon={ShoppingCart} iconBg="rgba(16, 185, 129, 0.14)" iconColor="#34D399" />
        <KPICard
          title="Sales Value"
          value={`₹${sales.reduce((s, x) => s + Number(x.grand_total || 0), 0).toLocaleString('en-IN')}`}
          icon={ShoppingCart}
          iconBg="rgba(245, 158, 11, 0.14)"
          iconColor="#FBBF24"
        />
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <Button
          variant={isPurchase ? 'primary' : 'secondary'}
          onClick={() => { setCart([]); handleTabSwitch('vendor_purchase'); }}
        >
          <Package size={16} /> Purchase Entry
        </Button>
        <Button
          variant={isSales ? 'primary' : 'secondary'}
          onClick={() => { setCart([]); handleTabSwitch('vendor_sales'); }}
        >
          <ShoppingCart size={16} /> Sales Entry
        </Button>
        <Button
          variant={currentTab === 'vendor_history' ? 'primary' : 'secondary'}
          onClick={() => handleTabSwitch('vendor_history')}
        >
          <FileText size={16} /> Entry History
        </Button>
      </div>

      {(isPurchase || isSales) && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.3fr) minmax(0, 1fr)', gap: '20px', alignItems: 'start' }}>
          {/* Left: Admin-Created Items Catalog */}
          <div style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
                Select Items
              </h3>
              <div style={{ position: 'relative', width: '240px' }}>
                <Search size={14} style={{ position: 'absolute', left: '10px', top: '11px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search item or SKU..."
                  style={{
                    width: '100%',
                    padding: '8px 10px 8px 30px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-app)',
                    color: 'var(--text-primary)',
                    fontSize: '13px'
                  }}
                />
              </div>
            </div>

            {loading ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>Loading items...</p>
            ) : itemOptions.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>No items found.</p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: '12px' }}>
                {itemOptions.map((item) => {
                  const avail = inventoryBySku[item.sku]?.available ?? 0;
                  const outOfStock = !isPurchase && avail <= 0;
                  return (
                    <div
                      key={item.sku}
                      style={{
                        border: '1px solid var(--border-color)',
                        borderRadius: '10px',
                        padding: '12px',
                        background: 'var(--bg-app)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                        opacity: outOfStock ? 0.65 : 1
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '6px' }}>
                          <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>
                            {item.productName}
                          </div>
                          <span
                            style={{
                              fontSize: '10px',
                              fontWeight: 700,
                              padding: '2px 6px',
                              borderRadius: '999px',
                              whiteSpace: 'nowrap',
                              background: avail > 0 ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)',
                              color: avail > 0 ? '#10b981' : '#ef4444'
                            }}
                          >
                            Stock: {avail}
                          </span>
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {item.packSize}{item.displaySku ? ` • ${item.displaySku}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, color: 'var(--brand-blue)' }}>
                          ₹{item.defaultPrice.toLocaleString('en-IN')}
                        </span>
                        <Button
                          size="small"
                          variant="primary"
                          disabled={outOfStock}
                          onClick={() => addToCart(item)}
                        >
                          <Plus size={14} /> {outOfStock ? 'No Stock' : 'Add'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Entry Form */}
          <form
            onSubmit={isPurchase ? handleSubmitPurchase : handleSubmitSale}
            style={{
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px'
            }}
          >
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>
              {isPurchase ? 'New Purchase Entry' : 'New Sales Entry'}
            </h3>

            {isSales ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <Input
                  label="Customer / Fleet Name *"
                  icon={User}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setFieldErrors(prev => ({ ...prev, customerName: validateCustomerName(e.target.value) }));
                  }}
                  placeholder="e.g. Kalinga Transport Co."
                  error={fieldErrors.customerName}
                />
                <Input
                  label="Customer Phone Number *"
                  icon={Phone}
                  value={customerPhone}
                  onChange={(e) => {
                    const sanitized = e.target.value.replace(/[^\d+\s-]/g, '');
                    setCustomerPhone(sanitized);
                    setFieldErrors(prev => ({ ...prev, customerPhone: validateCustomerPhone(sanitized) }));
                  }}
                  placeholder="10-digit mobile number"
                  error={fieldErrors.customerPhone}
                />
                <Input
                  label="Vehicle Number *"
                  icon={Truck}
                  value={vehicleNo}
                  onChange={(e) => {
                    const sanitized = e.target.value.toUpperCase().replace(/[^A-Z0-9\s-]/g, '');
                    setVehicleNo(sanitized);
                    setFieldErrors(prev => ({ ...prev, vehicleNo: validateVehicleNo(sanitized) }));
                  }}
                  placeholder="e.g. OD05AX4892"
                  error={fieldErrors.vehicleNo}
                />
              </div>
            ) : (
              <Input
                label="Supplier Bill / Reference No. (Optional)"
                value={supplierBillNo}
                onChange={(e) => setSupplierBillNo(e.target.value)}
                placeholder="e.g. SUP-INV-2026-001"
              />
            )}

            {/* Selected Items */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}>
              <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '8px' }}>
                Selected Items ({cart.length})
              </div>
              {cart.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0 }}>
                  Add items from the catalog on the left.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {cart.map((item) => (
                    <div
                      key={item.sku}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        padding: '8px',
                        borderRadius: '8px',
                        background: 'var(--bg-app)',
                        border: '1px solid var(--border-color)'
                      }}
                    >
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '12px', fontWeight: 700 }}>{item.productName}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{item.packSize}</div>
                      </div>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateCartPrice(item.sku, e.target.value)}
                        style={{ width: '76px', padding: '4px 6px', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '12px' }}
                        title="Unit Price"
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button type="button" onClick={() => updateCartQty(item.sku, (Number(item.qty) || 1) - 1)} style={{ padding: '4px', cursor: 'pointer' }}>
                          <Minus size={12} />
                        </button>
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.qty}
                          onChange={(e) => handleQtyInput(item.sku, e.target.value)}
                          onBlur={() => handleQtyBlur(item.sku)}
                          style={{
                            width: '44px',
                            padding: '3px 4px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color)',
                            textAlign: 'center',
                            fontWeight: 700,
                            fontSize: '12px'
                          }}
                          title="Quantity"
                          aria-label={`Quantity for ${item.productName}`}
                        />
                        <button type="button" onClick={() => updateCartQty(item.sku, (Number(item.qty) || 0) + 1)} style={{ padding: '4px', cursor: 'pointer' }}>
                          <Plus size={12} />
                        </button>
                      </div>
                      <button type="button" onClick={() => updateCartQty(item.sku, 0)} style={{ color: '#ef4444', cursor: 'pointer', background: 'none', border: 'none' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment & Notes */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '4px' }}>Payment Mode</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{ width: '100%', padding: '8px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-app)', color: 'var(--text-primary)' }}
                >
                  <option value="UPI">UPI / QR</option>
                  <option value="Cash">Cash</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <Input
                label="Payment Ref (Optional)"
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="UTR / Ref #"
              />
            </div>

            <Input
              label="Notes (Optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Remarks..."
            />

            {/* Totals Summary */}
            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '10px', fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Taxable Value</span>
                <span>₹{totals.taxable.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>CGST + SGST</span>
                <span>₹{(totals.cgst + totals.sgst).toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Round Off</span>
                <span style={{ color: Math.abs(totals.roundOff) < 0.001 ? 'var(--text-secondary)' : (totals.roundOff >= 0 ? '#10b981' : '#f59e0b'), fontWeight: 600 }}>
                  {Math.abs(totals.roundOff) < 0.001
                    ? '₹0.00'
                    : (totals.roundOff >= 0 ? `+₹${totals.roundOff.toFixed(2)}` : `-₹${Math.abs(totals.roundOff).toFixed(2)}`)}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '16px', marginTop: '4px' }}>
                <span>Grand Total</span>
                <span>₹{totals.grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <Button type="submit" variant="primary" disabled={submitting || cart.length === 0}>
              <CheckCircle2 size={16} /> {submitting ? 'Saving...' : (isPurchase ? 'Save Purchase Entry' : 'Save Sales Entry')}
            </Button>
          </form>
        </div>
      )}

      {currentTab === 'vendor_history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', gap: '10px' }}>
            <Button
              variant={historyMode === 'sales' ? 'primary' : 'secondary'}
              onClick={() => setHistoryMode('sales')}
            >
              Sales Entries ({sales.length})
            </Button>
            <Button
              variant={historyMode === 'purchases' ? 'primary' : 'secondary'}
              onClick={() => setHistoryMode('purchases')}
            >
              Purchase Entries ({purchases.length})
            </Button>
          </div>
          <DataTable
            columns={historyMode === 'sales' ? salesColumns : purchaseColumns}
            data={historyMode === 'sales' ? sales : purchases}
            emptyMessage={`No ${historyMode} entries recorded yet.`}
          />
        </div>
      )}
    </div>
  );
};
