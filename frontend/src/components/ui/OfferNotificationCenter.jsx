import React, { useState, useEffect } from 'react';
import {
  Bell,
  X,
  Tag,
  Sparkles,
  Check,
  Copy,
  Smartphone,
  Send,
  Clock,
  ShieldCheck,
  Zap,
  ArrowRight,
  CheckCircle2,
  Package
} from 'lucide-react';
import { Button } from './Button';
import { PromotionAPI } from '../../services/api';

export const OfferNotificationCenter = ({
  isOpen,
  onClose,
  onApplyPromo
}) => {
  const [offers, setOffers] = useState([]);
  const [pushEnabled, setPushEnabled] = useState(() => {
    return localStorage.getItem('ub_push_alerts') === 'true';
  });
  const [copiedCode, setCopiedCode] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [subscribedSuccess, setSubscribedSuccess] = useState(false);

  // Fetch dynamic promotions from DB
  useEffect(() => {
    const fetchPromos = async () => {
      try {
        const dbPromos = await PromotionAPI.getAll();
        if (dbPromos && Array.isArray(dbPromos)) {
          setOffers(
            dbPromos.map((p) => ({
              id: p.id,
              title: p.title,
              description: p.description,
              badge: p.badge || 'Flash Deal',
              promoCode: p.promo_code || 'UBP2026',
              discountPercent: p.discount_percent || 'Special Rate',
              targetProduct: p.target_product || 'All UltraBlue+ Fluids',
              validUntil: '30-Sep-2026',
              isActive: true
            }))
          );
        }
      } catch (e) {
        console.error('Error fetching promo offers:', e);
        setOffers([]);
      }
    };
    fetchPromos();
  }, []);

  const handleTogglePush = () => {
    const nextState = !pushEnabled;
    setPushEnabled(nextState);
    localStorage.setItem('ub_push_alerts', String(nextState));
    if (nextState && 'Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const handleSubscribeWhatsapp = (e) => {
    e.preventDefault();
    if (whatsappPhone.trim().length >= 10) {
      setSubscribedSuccess(true);
      setTimeout(() => {
        setSubscribedSuccess(false);
        setWhatsappPhone('');
      }, 5000);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 8, 20, 0.82)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        zIndex: 999999,
        display: 'flex',
        justifyContent: 'flex-end',
        animation: 'fadeIn 0.2s ease-out'
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '470px',
          height: '100%',
          backgroundColor: 'var(--bg-card)',
          borderLeft: '1px solid rgba(0, 200, 245, 0.22)',
          boxShadow: '-16px 0 48px rgba(0, 0, 0, 0.65)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Eye-Catching Gradient Hero Header */}
        <div
          style={{
            padding: '22px 24px 20px',
            background: 'linear-gradient(135deg, #040D1E 0%, #0A2558 55%, #0D3B66 100%)',
            borderBottom: '1px solid rgba(0, 200, 245, 0.25)',
            color: '#FFFFFF',
            position: 'relative',
            overflow: 'hidden'
          }}
        >
          {/* Subtle decorative glow orb */}
          <div
            style={{
              position: 'absolute',
              top: '-30px',
              right: '-30px',
              width: '130px',
              height: '130px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(245, 158, 11, 0.28) 0%, transparent 70%)',
              pointerEvents: 'none'
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 6px 18px rgba(245, 158, 11, 0.45)',
                  color: '#040D1E',
                  flexShrink: 0
                }}
              >
                <Zap size={22} fill="#040D1E" />
              </div>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                  <span
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '50%',
                      backgroundColor: '#10B981',
                      boxShadow: '0 0 8px #10B981'
                    }}
                  />
                  <span style={{ fontSize: '10px', fontWeight: 800, letterSpacing: '0.08em', color: '#7DD3FC', textTransform: 'uppercase' }}>
                    Live Factory Flash Deals
                  </span>
                </div>
                <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.01em' }}>
                  Flash Offers &amp; Fleet Deals
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              aria-label="Close Flash Offers"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                borderRadius: '10px',
                width: '34px',
                height: '34px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                cursor: 'pointer'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, overflowY: 'auto' }}>
          {/* Offers Showcase */}
          {offers.length === 0 ? (
            <div
              style={{
                padding: '28px 20px',
                borderRadius: '14px',
                border: '1px dashed var(--border-medium)',
                textAlign: 'center',
                color: 'var(--text-muted)',
                fontSize: '13px'
              }}
            >
              <Sparkles size={24} color="#F59E0B" style={{ marginBottom: '8px' }} />
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                No active flash offers right now
              </div>
              <div>Subscribe below for instant WhatsApp rate alerts.</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  style={{
                    background: 'linear-gradient(180deg, rgba(245, 158, 11, 0.08) 0%, var(--bg-app) 42%)',
                    borderRadius: '16px',
                    border: '1px solid rgba(245, 158, 11, 0.35)',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 10px 26px rgba(0, 0, 0, 0.12)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                >
                  {/* Top Gold Accent Bar */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: '3px',
                      background: 'linear-gradient(90deg, #F59E0B 0%, #00C8F5 100%)'
                    }}
                  />

                  {/* Badge + Discount Highlight */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        background: 'linear-gradient(135deg, #F59E0B 0%, #FBBF24 100%)',
                        color: '#040D1E',
                        fontSize: '11px',
                        fontWeight: 900,
                        padding: '4px 10px',
                        borderRadius: '999px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.03em'
                      }}
                    >
                      <Sparkles size={11} />
                      {offer.discountPercent}
                    </span>

                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
                      <Clock size={12} color="#00C8F5" />
                      Valid until {offer.validUntil}
                    </span>
                  </div>

                  {/* Offer Title & Description */}
                  <div>
                    <h4 style={{ margin: '0 0 4px 0', fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                      {offer.title}
                    </h4>
                    <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                      {offer.description}
                    </p>
                  </div>

                  {/* Target Product Pill */}
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '11.5px', fontWeight: 600, color: 'var(--brand-cyan)' }}>
                    <Package size={13} />
                    <span>Applicable on: {offer.targetProduct}</span>
                  </div>

                  {/* Coupon Ticket Strip */}
                  {offer.promoCode && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        backgroundColor: 'var(--bg-card)',
                        border: '1.5px dashed rgba(0, 200, 245, 0.45)',
                        padding: '10px 14px',
                        borderRadius: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Tag size={14} color="#00C8F5" />
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>CODE:</span>
                        <code style={{ fontSize: '13.5px', fontWeight: 900, color: '#FBBF24', letterSpacing: '0.06em' }}>
                          {offer.promoCode}
                        </code>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyCode(offer.promoCode)}
                        style={{
                          background: copiedCode === offer.promoCode ? 'rgba(16, 185, 129, 0.15)' : 'rgba(0, 200, 245, 0.12)',
                          border: `1px solid ${copiedCode === offer.promoCode ? '#10B981' : 'rgba(0, 200, 245, 0.3)'}`,
                          borderRadius: '7px',
                          padding: '5px 10px',
                          color: copiedCode === offer.promoCode ? '#10B981' : '#00C8F5',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        {copiedCode === offer.promoCode ? (
                          <>
                            <Check size={12} />
                            <span>Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={12} />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Full-width CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onApplyPromo?.(offer);
                    }}
                    style={{
                      width: '100%',
                      padding: '11px 16px',
                      borderRadius: '10px',
                      border: 'none',
                      background: 'linear-gradient(135deg, #0077E6 0%, #00C8F5 100%)',
                      color: '#040D1E',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      boxShadow: '0 6px 18px rgba(0, 200, 245, 0.3)'
                    }}
                  >
                    <span>Apply Deal to Quote Form</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Browser Push Notifications Toggle Card */}
          <div
            style={{
              backgroundColor: pushEnabled ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-app)',
              border: pushEnabled ? '1px solid #10B981' : '1px solid var(--border-medium)',
              borderRadius: '14px',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Bell size={18} color={pushEnabled ? '#10B981' : '#00C8F5'} />
              <div>
                <strong style={{ fontSize: '13px', color: 'var(--text-primary)', display: 'block' }}>
                  Instant Price Drop Alerts
                </strong>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {pushEnabled ? 'Enabled for flash deal notifications' : 'Get notified when factory offers go live'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleTogglePush}
              aria-label="Toggle Push Notifications"
              style={{
                backgroundColor: pushEnabled ? '#10B981' : 'var(--border-medium)',
                border: 'none',
                borderRadius: '50px',
                width: '46px',
                height: '24px',
                position: 'relative',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease',
                flexShrink: 0
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: '2px',
                  left: pushEnabled ? '24px' : '2px',
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: '#FFFFFF',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                  transition: 'left 0.2s ease'
                }}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
