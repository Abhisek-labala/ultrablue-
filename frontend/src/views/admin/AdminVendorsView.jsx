import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  CheckCircle2,
  XCircle,
  KeyRound,
  Power,
  Download,
  Clock,
  RefreshCw,
  Eye
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { DataTable } from '../../components/ui/DataTable';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { KPICard } from '../../components/ui/KPICard';
import { VendorAPI } from '../../services/api';

const validateEmail = (email) => {
  if (!email || !email.trim()) return 'Email address is required.';
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!regex.test(email.trim())) return 'Please enter a valid email address.';
  return '';
};

const validatePhone = (phone) => {
  const clean = String(phone || '').replace(/\D/g, '');
  if (!clean) return 'Mobile number is required.';
  if (clean.length !== 10) return `Mobile number must be 10 digits (currently ${clean.length}).`;
  if (!/^[6-9]/.test(clean)) return 'Mobile number must start with 6, 7, 8, or 9.';
  return '';
};

export const AdminVendorsView = ({
  vendors = [],
  onRefresh,
  onShowToast,
  exportToCSV,
  onViewVendorEntries
}) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isResetPinModalOpen, setIsResetPinModalOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [newPinValue, setNewPinValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    onRefresh?.();
  }, []);

  const [newVendorForm, setNewVendorForm] = useState({
    name: '',
    email: '',
    phone: '',
    businessName: '',
    password: ''
  });

  const pendingCount = vendors.filter(v => String(v.status).toUpperCase() === 'PENDING').length;
  const activeCount = vendors.filter(v => String(v.status).toUpperCase() === 'ACTIVE').length;
  const totalSalesAmt = vendors.reduce((s, v) => s + Number(v.totalSalesAmount || 0), 0);

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    const errs = {
      name: !newVendorForm.name.trim() || newVendorForm.name.trim().length < 3 ? 'Full Name must be at least 3 characters.' : '',
      email: validateEmail(newVendorForm.email),
      phone: validatePhone(newVendorForm.phone),
      businessName: !newVendorForm.businessName.trim() ? 'Business / Shop Name is required.' : '',
      password: !newVendorForm.password || newVendorForm.password.length < 4 ? 'Password / PIN must be at least 4 characters.' : ''
    };
    setFormErrors(errs);
    if (Object.values(errs).some(Boolean)) return;

    try {
      setSubmitting(true);
      await VendorAPI.create({
        name: newVendorForm.name.trim(),
        email: newVendorForm.email.trim(),
        phone: newVendorForm.phone.trim(),
        businessName: newVendorForm.businessName.trim(),
        password: newVendorForm.password,
        status: 'ACTIVE'
      });
      onShowToast?.(`Vendor account created for ${newVendorForm.name.trim()}.`, 'success');
      setIsAddModalOpen(false);
      setNewVendorForm({ name: '', email: '', phone: '', businessName: '', password: '' });
      setFormErrors({});
      onRefresh?.();
    } catch (err) {
      onShowToast?.(err.message || 'Failed to create vendor.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (vendor, newStatus) => {
    try {
      await VendorAPI.updateStatus(vendor.id, newStatus);
      onShowToast?.(`Vendor ${vendor.name} updated to ${newStatus}.`, 'success');
      onRefresh?.();
    } catch (err) {
      onShowToast?.(err.message || 'Failed to update vendor status.', 'error');
    }
  };

  const openVendorDetails = (vendor, initialTab = 'sales') => {
    onViewVendorEntries?.(String(vendor.id), initialTab);
  };

  const handleResetPin = async (e) => {
    e.preventDefault();
    if (!selectedVendor || !newPinValue || newPinValue.trim().length < 4) {
      onShowToast?.('PIN / Password must be at least 4 characters.', 'error');
      return;
    }
    try {
      setSubmitting(true);
      await VendorAPI.resetPin(selectedVendor.id, newPinValue.trim());
      onShowToast?.(`Password/PIN reset for ${selectedVendor.name}.`, 'success');
      setIsResetPinModalOpen(false);
      setNewPinValue('');
      setSelectedVendor(null);
    } catch (err) {
      onShowToast?.(err.message || 'Failed to reset PIN.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      accessor: 'name',
      header: 'Vendor / Business',
      render: (_, row) => (
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{row.name}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{row.businessName || '—'}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{row.email}</div>
        </div>
      )
    },
    {
      key: 'phone',
      accessor: 'phone',
      header: 'Phone',
      render: (val) => <span style={{ fontWeight: 600 }}>{val || '—'}</span>
    },
    {
      key: 'status',
      accessor: 'status',
      header: 'Status',
      render: (val) => {
        const s = String(val || '').toUpperCase();
        const variant = s === 'ACTIVE' ? 'success' : s === 'PENDING' ? 'warning' : 'danger';
        return <StatusBadge status={s} variant={variant} />;
      }
    },
    {
      key: 'totalPurchases',
      accessor: 'totalPurchases',
      header: 'Purchases',
      render: (_, row) => (
        <button
          type="button"
          onClick={() => openVendorDetails(row, 'purchases')}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
          title="Click to view purchase details"
        >
          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{row.totalPurchases || 0} entries</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textDecoration: 'underline' }}>
            ₹{Number(row.totalPurchaseAmount || 0).toLocaleString('en-IN')}
          </div>
        </button>
      )
    },
    {
      key: 'totalSales',
      accessor: 'totalSales',
      header: 'Sales',
      render: (_, row) => (
        <button
          type="button"
          onClick={() => openVendorDetails(row, 'sales')}
          style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', cursor: 'pointer' }}
          title="Click to view sales details"
        >
          <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{row.totalSales || 0} entries</div>
          <div style={{ fontSize: '12px', color: 'var(--brand-blue)', textDecoration: 'underline' }}>
            ₹{Number(row.totalSalesAmount || 0).toLocaleString('en-IN')}
          </div>
        </button>
      )
    },
    {
      key: 'actions',
      accessor: 'id',
      header: 'Actions',
      sortable: false,
      render: (_, row) => {
        const s = String(row.status || '').toUpperCase();
        return (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {s === 'PENDING' && (
              <>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => handleStatusChange(row, 'ACTIVE')}
                >
                  <CheckCircle2 size={14} /> Approve
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => handleStatusChange(row, 'REJECTED')}
                >
                  <XCircle size={14} /> Reject
                </Button>
              </>
            )}
            {s === 'ACTIVE' && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleStatusChange(row, 'SUSPENDED')}
              >
                <Power size={14} /> Suspend
              </Button>
            )}
            {(s === 'SUSPENDED' || s === 'REJECTED') && (
              <Button
                size="sm"
                variant="primary"
                onClick={() => handleStatusChange(row, 'ACTIVE')}
              >
                <CheckCircle2 size={14} /> Activate
              </Button>
            )}
            <Button
              size="sm"
              variant="ghost"
              onClick={() => openVendorDetails(row, 'sales')}
            >
              <Eye size={14} /> Details
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setSelectedVendor(row);
                setNewPinValue('');
                setIsResetPinModalOpen(true);
              }}
            >
              <KeyRound size={14} /> Reset PIN
            </Button>
          </div>
        );
      }
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
            Vendor Accounts & Approvals
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--text-secondary)' }}>
            Create vendor accounts or approve self-registered vendors for Purchase & Sales Entry access.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button variant="secondary" onClick={() => onRefresh?.()}>
            <RefreshCw size={16} /> Refresh
          </Button>
          {exportToCSV && (
            <Button
              variant="secondary"
              onClick={() => {
                const cleanVendors = vendors.map((v) => ({
                  'Vendor Name': v.name || '',
                  'Business Name': v.businessName || '',
                  'Email': v.email || '',
                  'Phone': v.phone || '',
                  'Status': v.status || '',
                  'Total Purchases': v.totalPurchases || 0,
                  'Purchase Amount': Number(v.totalPurchaseAmount || 0).toFixed(2),
                  'Total Sales': v.totalSales || 0,
                  'Sales Amount': Number(v.totalSalesAmount || 0).toFixed(2),
                  'Joined Date': v.joinedDate || ''
                }));
                exportToCSV('UltraBlue_Vendors', cleanVendors);
              }}
            >
              <Download size={16} /> Export CSV
            </Button>
          )}
          <Button variant="primary" onClick={() => setIsAddModalOpen(true)}>
            <Plus size={16} /> Add Vendor
          </Button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <KPICard title="Total Vendors" value={vendors.length} icon={Building2} iconBg="rgba(0, 143, 224, 0.14)" iconColor="#38BDF8" />
        <KPICard title="Active Vendors" value={activeCount} icon={CheckCircle2} iconBg="rgba(16, 185, 129, 0.14)" iconColor="#34D399" />
        <KPICard title="Pending Approvals" value={pendingCount} icon={Clock} iconBg="rgba(245, 158, 11, 0.14)" iconColor="#FBBF24" />
        <KPICard title="Total Vendor Sales" value={`₹${totalSalesAmt.toLocaleString('en-IN')}`} icon={Building2} iconBg="rgba(99, 102, 241, 0.14)" iconColor="#818CF8" />
      </div>

      <DataTable
        columns={columns}
        data={vendors}
        emptyMessage="No vendor accounts registered yet."
      />

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Create Vendor Account"
      >
        <form onSubmit={handleCreateVendor} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            label="Full Name *"
            value={newVendorForm.name}
            onChange={(e) => setNewVendorForm({ ...newVendorForm, name: e.target.value })}
            placeholder="e.g. Suresh Patra"
            error={formErrors.name}
          />
          <Input
            label="Business / Shop Name *"
            value={newVendorForm.businessName}
            onChange={(e) => setNewVendorForm({ ...newVendorForm, businessName: e.target.value })}
            placeholder="e.g. Maa Tarini Auto Spares"
            error={formErrors.businessName}
          />
          <Input
            label="Email Address *"
            type="email"
            value={newVendorForm.email}
            onChange={(e) => setNewVendorForm({ ...newVendorForm, email: e.target.value })}
            placeholder="vendor@domain.com"
            error={formErrors.email}
          />
          <Input
            label="Mobile Number *"
            value={newVendorForm.phone}
            onChange={(e) => setNewVendorForm({ ...newVendorForm, phone: e.target.value })}
            placeholder="10-digit mobile number"
            error={formErrors.phone}
          />
          <Input
            label="Initial Password / PIN *"
            type="password"
            value={newVendorForm.password}
            onChange={(e) => setNewVendorForm({ ...newVendorForm, password: e.target.value })}
            placeholder="Minimum 4 characters"
            error={formErrors.password}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Creating...' : 'Create Vendor'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isResetPinModalOpen}
        onClose={() => setIsResetPinModalOpen(false)}
        title={`Reset Password / PIN — ${selectedVendor?.name || ''}`}
      >
        <form onSubmit={handleResetPin} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Input
            label="New Password / PIN *"
            type="password"
            value={newPinValue}
            onChange={(e) => setNewPinValue(e.target.value)}
            placeholder="Minimum 4 characters"
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button type="button" variant="secondary" onClick={() => setIsResetPinModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Reset PIN'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
