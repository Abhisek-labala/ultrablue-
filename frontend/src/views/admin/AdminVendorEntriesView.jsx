import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingCart,
  Package,
  Download,
  RefreshCw
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { KPICard } from '../../components/ui/KPICard';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { VendorAPI, VendorEntryAPI } from '../../services/api';

export const AdminVendorEntriesView = ({
  initialVendorId = '',
  initialMode = 'sales',
  exportToCSV
}) => {
  const [mode, setMode] = useState(initialMode || 'sales');
  const [selectedVendorId, setSelectedVendorId] = useState(initialVendorId || '');
  const [vendors, setVendors] = useState([]);
  const [sales, setSales] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialVendorId !== undefined) setSelectedVendorId(initialVendorId || '');
  }, [initialVendorId]);

  useEffect(() => {
    if (initialMode) setMode(initialMode);
  }, [initialMode]);

  const loadData = async (vendorId = selectedVendorId) => {
    setLoading(true);
    try {
      const [vendorList, salesList, purchaseList] = await Promise.all([
        VendorAPI.getAll().catch(() => []),
        VendorEntryAPI.getSales(vendorId || null).catch(() => []),
        VendorEntryAPI.getPurchases(vendorId || null).catch(() => [])
      ]);
      setVendors(Array.isArray(vendorList) ? vendorList : []);
      setSales(Array.isArray(salesList) ? salesList : []);
      setPurchases(Array.isArray(purchaseList) ? purchaseList : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(selectedVendorId);
  }, [selectedVendorId]);

  const vendorMap = useMemo(() => {
    const map = {};
    vendors.forEach(v => {
      map[String(v.id)] = v;
    });
    return map;
  }, [vendors]);

  const totalSalesAmount = useMemo(
    () => sales.reduce((s, x) => s + Number(x.grand_total || 0), 0),
    [sales]
  );

  const totalPurchaseAmount = useMemo(
    () => purchases.reduce((s, p) => s + Number(p.grand_total || 0), 0),
    [purchases]
  );

  const formatItemsForCsv = (items) => {
    if (!Array.isArray(items) || items.length === 0) return '';
    return items
      .map((i) => {
        const name = String(i.product_name || 'Item').trim();
        const pack = String(i.pack_size || '').trim();
        const showPack = pack && pack.toLowerCase() !== name.toLowerCase();
        return `• ${name}${showPack ? ` (${pack})` : ''} x ${i.quantity}`;
      })
      .join('\n');
  };

  const handleExportCsv = () => {
    if (!exportToCSV) return;
    if (mode === 'sales') {
      const cleanSales = sales.map((s) => ({
        'Sale No': s.sale_number || '',
        'Date': s.created_at ? new Date(s.created_at).toLocaleString('en-IN') : '',
        'Vendor Name': s.vendor_name || vendorMap[String(s.vendor_user_id)]?.name || '',
        'Customer Name': s.customer_name || '',
        'Customer Phone': s.customer_phone || '',
        'Vehicle No': s.vehicle_number || '',
        'Items': formatItemsForCsv(s.items),
        'Payment Mode': s.payment_method || '',
        'Taxable Amount': Number(s.taxable_amount || 0).toFixed(2),
        'GST': Number((Number(s.cgst_amount || 0) + Number(s.sgst_amount || 0))).toFixed(2),
        'Grand Total': Number(s.grand_total || 0).toFixed(2)
      }));
      exportToCSV('vendor_sales_entries', cleanSales);
    } else {
      const cleanPurchases = purchases.map((p) => ({
        'Purchase No': p.purchase_number || '',
        'Date': p.created_at ? new Date(p.created_at).toLocaleString('en-IN') : '',
        'Vendor Name': p.vendor_name || vendorMap[String(p.vendor_user_id)]?.name || '',
        'Supplier Bill No': p.supplier_bill_no || '',
        'Items': formatItemsForCsv(p.items),
        'Payment Mode': p.payment_method || '',
        'Taxable Amount': Number(p.taxable_amount || 0).toFixed(2),
        'GST': Number((Number(p.cgst_amount || 0) + Number(p.sgst_amount || 0))).toFixed(2),
        'Grand Total': Number(p.grand_total || 0).toFixed(2)
      }));
      exportToCSV('vendor_purchase_entries', cleanPurchases);
    }
  };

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

  const salesColumns = [
    {
      key: 'sale_number',
      accessor: 'sale_number',
      header: 'Sale #',
      render: (val) => <span style={{ fontWeight: 700 }}>{val}</span>
    },
    {
      key: 'vendor_name',
      accessor: 'vendor_name',
      header: 'Vendor',
      render: (val, row) => {
        const v = vendorMap[String(row.vendor_user_id)];
        return (
          <div>
            <div style={{ fontWeight: 700 }}>{val || v?.name || '—'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{v?.businessName || ''}</div>
          </div>
        );
      }
    },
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
    {
      key: 'payment_method',
      accessor: 'payment_method',
      header: 'Payment',
      render: (val) => <StatusBadge status={val || 'UPI'} variant="success" />
    },
    {
      key: 'grand_total',
      accessor: 'grand_total',
      header: 'Grand Total',
      render: (val) => <span style={{ fontWeight: 700 }}>₹{Number(val || 0).toLocaleString('en-IN')}</span>
    },
    {
      key: 'created_at',
      accessor: 'created_at',
      header: 'Date',
      render: (val) => (val ? new Date(val).toLocaleString('en-IN') : '—')
    }
  ];

  const purchaseColumns = [
    {
      key: 'purchase_number',
      accessor: 'purchase_number',
      header: 'Purchase #',
      render: (val) => <span style={{ fontWeight: 700 }}>{val}</span>
    },
    {
      key: 'vendor_name',
      accessor: 'vendor_name',
      header: 'Vendor',
      render: (val, row) => {
        const v = vendorMap[String(row.vendor_user_id)];
        return (
          <div>
            <div style={{ fontWeight: 700 }}>{val || v?.name || '—'}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{v?.businessName || ''}</div>
          </div>
        );
      }
    },
    {
      key: 'supplier_bill_no',
      accessor: 'supplier_bill_no',
      header: 'Supplier Bill #',
      render: (val) => val || '—'
    },
    {
      key: 'items',
      accessor: 'items',
      header: 'Items',
      sortable: false,
      render: (items) => renderItemsList(items)
    },
    {
      key: 'payment_method',
      accessor: 'payment_method',
      header: 'Payment',
      render: (val) => <StatusBadge status={val || 'UPI'} variant="info" />
    },
    {
      key: 'grand_total',
      accessor: 'grand_total',
      header: 'Grand Total',
      render: (val) => <span style={{ fontWeight: 700 }}>₹{Number(val || 0).toLocaleString('en-IN')}</span>
    },
    {
      key: 'created_at',
      accessor: 'created_at',
      header: 'Date',
      render: (val) => (val ? new Date(val).toLocaleString('en-IN') : '—')
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Vendor Sales & Purchase Entries
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
            Full ledger of all vendor purchase and customer sales entries.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            value={selectedVendorId}
            onChange={(e) => setSelectedVendorId(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: '13px'
            }}
          >
            <option value="">All Vendors</option>
            {vendors.map(v => (
              <option key={v.id} value={String(v.id)}>
                {v.name} ({v.businessName || v.email})
              </option>
            ))}
          </select>

          <Button variant="secondary" onClick={() => loadData(selectedVendorId)}>
            <RefreshCw size={16} /> Refresh
          </Button>

          {exportToCSV && (
            <Button
              variant="secondary"
              onClick={handleExportCsv}
            >
              <Download size={16} /> Export CSV
            </Button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <KPICard
          title="Vendor Sales Entries"
          value={sales.length}
          icon={ShoppingCart}
          iconBg="rgba(16, 185, 129, 0.14)"
          iconColor="#34D399"
        />
        <KPICard
          title="Vendor Sales Value"
          value={`₹${totalSalesAmount.toLocaleString('en-IN')}`}
          icon={ShoppingCart}
          iconBg="rgba(0, 143, 224, 0.14)"
          iconColor="#38BDF8"
        />
        <KPICard
          title="Vendor Purchase Entries"
          value={purchases.length}
          icon={Package}
          iconBg="rgba(99, 102, 241, 0.14)"
          iconColor="#818CF8"
        />
        <KPICard
          title="Vendor Purchase Value"
          value={`₹${totalPurchaseAmount.toLocaleString('en-IN')}`}
          icon={Package}
          iconBg="rgba(245, 158, 11, 0.14)"
          iconColor="#FBBF24"
        />
      </div>

      <div style={{ display: 'flex', gap: '10px' }}>
        <Button
          variant={mode === 'sales' ? 'primary' : 'secondary'}
          onClick={() => setMode('sales')}
        >
          <ShoppingCart size={16} /> Sales Entries ({sales.length})
        </Button>
        <Button
          variant={mode === 'purchases' ? 'primary' : 'secondary'}
          onClick={() => setMode('purchases')}
        >
          <Package size={16} /> Purchase Entries ({purchases.length})
        </Button>
      </div>

      <DataTable
        columns={mode === 'sales' ? salesColumns : purchaseColumns}
        data={mode === 'sales' ? sales : purchases}
        emptyMessage={loading ? 'Loading entries...' : `No vendor ${mode} entries recorded yet.`}
      />
    </div>
  );
};
