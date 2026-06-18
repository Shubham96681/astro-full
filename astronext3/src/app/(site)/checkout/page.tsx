'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CreditCard, Check, MapPin, Plus } from 'lucide-react';
import { useCheckoutSticky } from '@/context/CheckoutStickyContext';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { INDIAN_STATES } from '@/content/indianStates';
import {
  createAddress,
  fetchAddressesByUserId,
  formatAddressLine,
  formatAddressParts,
  lookupUserByPhone,
  normalizeCouponInput,
  normalizePhone,
  resolveUserIdByPhone,
  validateCouponCode,
  type UserAddress,
} from '@/lib/checkout';
import { initPayuCheckout, redirectToPayuCheckout, validateCartWithShopify } from '@/lib/payments';
import { formatInr } from '@/lib/formatInr';
import { restrictPhoneInput } from '@/lib/phone';
import { ROUTES } from '@/routes/paths';

export default function CheckoutPage() {
  const {
    user,
    token,
    isLoading: authLoading,
    refreshSession,
    addresses: authAddresses,
    addressesLoading: authAddressesLoading,
    refreshAddresses,
  } = useAuth();
  const { cartItems, subtotal, cartHydrated } = useCart();
  const { publish: publishCheckoutSticky } = useCheckoutSticky();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [addressLabel, setAddressLabel] = useState('');
  const [userId, setUserId] = useState('');
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(true);
  const [phoneLookupLoading, setPhoneLookupLoading] = useState(false);
  const [addressesLoading, setAddressesLoading] = useState(false);
  const [coupon, setCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [couponApplied, setCouponApplied] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [phoneLookupError, setPhoneLookupError] = useState('');
  const [savingAddress, setSavingAddress] = useState(false);
  const [saveAddressError, setSaveAddressError] = useState('');
  const [saveAddressSuccess, setSaveAddressSuccess] = useState('');
  const [phoneSavedToAccount, setPhoneSavedToAccount] = useState(false);

  const isLoggedIn = Boolean(user?.id);
  /** Logged-in Google/email users may lack MOBILE in DB — PayU still needs a phone at payment time. */
  const needsPhoneForPay = !isLoggedIn || user?.has_mobile !== true;
  const totalQty = useMemo(() => cartItems.reduce((sum, item) => sum + item.qty, 0), [cartItems]);
  const delivery: number = 0;
  const total = subtotal + delivery;

  useEffect(() => {
    document.body.classList.add('checkout-page-active');
    return () => document.body.classList.remove('checkout-page-active');
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    if (cartItems.length === 0) {
      publishCheckoutSticky(null);
      return;
    }
    publishCheckoutSticky({ total, delivery, submitting, submitError });
    return () => publishCheckoutSticky(null);
  }, [cartHydrated, cartItems.length, total, delivery, submitting, submitError, publishCheckoutSticky]);

  const hasSavedAddresses = savedAddresses.length > 0;
  const showAddressForm = !hasSavedAddresses || isAddingNewAddress;
  const showSavedAddressPicker = hasSavedAddresses && !isAddingNewAddress;

  const addressSummary = useMemo(() => {
    if (!line1.trim() || !pincode.trim()) return '';
    const fakeAddr: UserAddress = {
      id: 0,
      user_id: '',
      label: null,
      line1: line1.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: pincode.trim(),
      is_default: false,
    };
    return formatAddressLine(fakeAddr);
  }, [line1, city, stateName, pincode]);

  const canApplyCoupon = coupon.trim().length > 0 && coupon.trim().length <= 6;

  const applyAddressList = useCallback((list: UserAddress[]) => {
    setSavedAddresses(list);
    if (list.length > 0) {
      const preferred = list.find((a) => a.is_default) ?? list[0];
      setSelectedAddressId(preferred.id);
      setLine1(preferred.line1);
      setCity(preferred.city);
      setStateName(preferred.state);
      setPincode(preferred.pincode);
      setAddressLabel(preferred.label ?? '');
      setIsAddingNewAddress(false);
    } else {
      setSelectedAddressId(null);
      setIsAddingNewAddress(true);
    }
  }, []);

  const loadAddressesForUser = useCallback(
    async (uid: string, accessToken?: string | null, phone10?: string | null) => {
    setAddressesLoading(true);
    try {
      const list = await fetchAddressesByUserId(uid, accessToken, phone10);
      applyAddressList(list);
    } catch {
      setSavedAddresses([]);
      setSelectedAddressId(null);
      setIsAddingNewAddress(true);
    } finally {
      setAddressesLoading(false);
    }
  },
    [applyAddressList],
  );

  const applyLoggedInUser = useCallback(
    async (uid: string, displayName?: string, phone10?: string) => {
      setUserId(uid);
      setIsReturningUser(true);
      if (displayName) setName(displayName);
      if (phone10) setPhone(phone10);
      if (authAddresses.length > 0) {
        applyAddressList(authAddresses);
      } else {
        await loadAddressesForUser(uid, token, phone10 ?? user?.mobile ?? null);
      }
    },
    [applyAddressList, authAddresses, loadAddressesForUser, token, user?.mobile],
  );

  useEffect(() => {
    if (authLoading || !user?.id) return;
    void applyLoggedInUser(String(user.id), user.name, user.mobile);
    setPhoneLookupLoading(false);
    setPhoneLookupError('');
  }, [authLoading, user, applyLoggedInUser]);

  useEffect(() => {
    if (!isLoggedIn || authAddresses.length === 0) return;
    applyAddressList(authAddresses);
  }, [isLoggedIn, authAddresses, applyAddressList]);

  /** Auto-save mobile to account when logged-in user enters 10 digits (Google sign-in, etc.). */
  useEffect(() => {
    if (!isLoggedIn || !token || !needsPhoneForPay) return;
    const cleaned = normalizePhone(phone);
    if (cleaned.length !== 10) {
      setPhoneSavedToAccount(false);
      return;
    }

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const res = await fetch('/api/auth/mobile', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ phone: cleaned }),
          });
          if (!res.ok) return;
          setPhoneSavedToAccount(true);
          await refreshSession();
        } catch {
          /* Pay step still sends phone if save fails */
        }
      })();
    }, 600);

    return () => clearTimeout(timer);
  }, [phone, isLoggedIn, token, needsPhoneForPay, refreshSession]);

  const handlePhoneLookup = useCallback(async () => {
    if (isLoggedIn) return;
    const cleaned = normalizePhone(phone);
    if (cleaned.length !== 10) return;
    setPhoneLookupLoading(true);
    setPhoneLookupError('');
    try {
      const lookup = await lookupUserByPhone(cleaned);
      if (lookup.found) {
        setUserId(lookup.user_id);
        setIsReturningUser(true);
        if (lookup.name) setName(lookup.name);
        await loadAddressesForUser(lookup.user_id, null, cleaned);
      } else {
        setIsReturningUser(false);
        setUserId('');
        setSavedAddresses([]);
        setSelectedAddressId(null);
        setIsAddingNewAddress(true);
      }
    } catch {
      setPhoneLookupError('Could not verify mobile number.');
    } finally {
      setPhoneLookupLoading(false);
    }
  }, [phone, isLoggedIn, loadAddressesForUser]);

  useEffect(() => {
    if (isLoggedIn) return;
    const cleaned = normalizePhone(phone);
    if (cleaned.length !== 10) {
      if (!cleaned.length) {
        setIsReturningUser(false);
        setUserId('');
        setSavedAddresses([]);
      }
      return;
    }
    const timer = setTimeout(() => {
      void handlePhoneLookup();
    }, 400);
    return () => clearTimeout(timer);
  }, [phone, handlePhoneLookup, isLoggedIn]);

  const selectSavedAddress = (addr: UserAddress) => {
    setSelectedAddressId(addr.id);
    setLine1(addr.line1);
    setCity(addr.city);
    setStateName(addr.state);
    setPincode(addr.pincode);
    setAddressLabel(addr.label ?? '');
    setIsAddingNewAddress(false);
    setSaveAddressError('');
    setSaveAddressSuccess('');
  };

  const startNewAddress = () => {
    setIsAddingNewAddress(true);
    setSelectedAddressId(null);
    setLine1('');
    setCity('');
    setStateName('');
    setPincode('');
    setAddressLabel('');
    setSaveAddressError('');
    setSaveAddressSuccess('');
  };

  const validateContactAndAddress = (opts?: { requirePhone?: boolean }) => {
    const requirePhone = opts?.requirePhone ?? needsPhoneForPay;
    const customerName = name.trim() || (isReturningUser || isLoggedIn ? 'Customer' : '');
    const cleanedPhone = normalizePhone(phone);

    if (!customerName) {
      return { ok: false as const, message: 'Please enter your full name.', field: 'name' as const };
    }

    if (requirePhone && cleanedPhone.length !== 10) {
      return {
        ok: false as const,
        message: isLoggedIn
          ? 'Please enter your mobile number for delivery and payment.'
          : 'Please enter a 10-digit mobile number.',
        field: 'phone' as const,
      };
    }

    if (!line1.trim() || !city.trim() || !stateName.trim() || !pincode.trim()) {
      return {
        ok: false as const,
        message: 'Please enter a complete delivery address including state.',
        field: 'address' as const,
      };
    }
    if (pincode.trim().length !== 6) {
      return {
        ok: false as const,
        message: 'Please enter a valid 6-digit PIN code.',
        field: 'address' as const,
      };
    }

    return {
      ok: true as const,
      cleanedPhone,
      customerName,
      fullAddress: `${line1.trim()}, ${city.trim()}, ${stateName.trim()}, ${pincode.trim()}`,
    };
  };

  const resolveCheckoutUserId = async (cleanedPhone: string): Promise<string> => {
    if (isLoggedIn && user?.id) return String(user.id);
    if (userId) return userId;
    return resolveUserIdByPhone(cleanedPhone);
  };

  const handleSaveAddress = async () => {
    const validation = validateContactAndAddress({ requirePhone: !isLoggedIn });
    if (!validation.ok) {
      setSaveAddressError(validation.message);
      setSaveAddressSuccess('');
      return;
    }

    setSavingAddress(true);
    setSaveAddressError('');
    setSaveAddressSuccess('');
    try {
      const uid = await resolveCheckoutUserId(validation.cleanedPhone);
      setUserId(uid);
      if (!isLoggedIn) setIsReturningUser(true);

      const saved = await createAddress(
        {
          user_id: uid,
          line1: line1.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
          label: addressLabel.trim() || undefined,
          is_default: savedAddresses.length === 0,
        },
        token,
        validation.cleanedPhone,
      );

      setSavedAddresses((prev) => {
        const withoutDup = prev.filter((a) => a.id !== saved.id);
        return [saved, ...withoutDup];
      });
      selectSavedAddress(saved);
      setSaveAddressSuccess('Address saved successfully.');
      if (isLoggedIn) await refreshAddresses();
    } catch (err) {
      setSaveAddressError(err instanceof Error ? err.message : 'Could not save address');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleApplyCoupon = () => {
    const result = validateCouponCode(coupon);
    if (!result.valid) {
      setCouponError(result.message ?? 'Invalid code');
      setCouponApplied(false);
      return;
    }
    setCouponError('');
    setCouponApplied(true);
  };

  const phoneFieldBlock = (
    <>
      <label>
        Mobile Number
        <input
          value={phone}
          onChange={(e) => setPhone(restrictPhoneInput(e.target.value))}
          inputMode="numeric"
          maxLength={10}
          placeholder="10-digit mobile"
          autoComplete="tel"
        />
      </label>
      {isLoggedIn ? (
        <p className="checkout-field-hint">
          {phoneSavedToAccount
            ? 'Mobile saved to your account.'
            : needsPhoneForPay
              ? 'Required for delivery and payment — saved automatically when you enter 10 digits.'
              : 'For delivery & payment contact only — not used to verify your account.'}
        </p>
      ) : (
        <>
          <p className="checkout-field-hint">
            Enter your number to find saved addresses if you have an account.
          </p>
          {phoneLookupLoading && (
            <p className="checkout-offer-note">Looking up your account…</p>
          )}
          {phoneLookupError && (
            <p className="checkout-alert checkout-alert--error">{phoneLookupError}</p>
          )}
          {isReturningUser && !phoneLookupLoading && hasSavedAddresses && (
            <p className="checkout-alert checkout-alert--success">
              Account found — your saved addresses are shown above.
            </p>
          )}
          {isReturningUser && !phoneLookupLoading && !hasSavedAddresses && (
            <p className="checkout-alert checkout-alert--error">
              Account found, but no saved address exists for this number yet. Please add a new address.
            </p>
          )}
        </>
      )}
    </>
  );

  if (cartItems.length === 0) {
    return (
      <section className="cart-page site-shell">
        <header className="cart-page__header">
          <p className="cart-page__eyebrow">Astronext Divine Store</p>
          <h1 className="cart-page__title">Checkout</h1>
        </header>
        <div className="cart-page__empty">
          <p>No items to checkout yet.</p>
          <Link href={ROUTES.cart} className="cart-page__link">
            Go to cart
          </Link>
        </div>
      </section>
    );
  }

  return (
    <>
    <section className="cart-page site-shell cart-page--checkout">
      <header className="checkout-head">
        <div>
          <p className="cart-page__eyebrow">Secure checkout</p>
          <h1 className="cart-page__title">Complete Checkout</h1>
          <p className="cart-page__subtitle">
            {isLoggedIn || (isReturningUser && hasSavedAddresses)
              ? 'Select a saved address or add a new one'
              : 'Enter your mobile number to find saved addresses, or add delivery details'}
          </p>
        </div>
        <div className="checkout-head__stats">
          <p>
            Delivery <strong>{delivery === 0 ? 'Free' : `₹${delivery}`}</strong>
          </p>
        </div>
      </header>

      <form
        id="checkout-form"
        className="checkout-grid"
        onSubmit={async (e) => {
          e.preventDefault();
          if (submitting) return;

          const validation = validateContactAndAddress({ requirePhone: needsPhoneForPay });
          if (!validation.ok) {
            setSubmitError(validation.message);
            if (hasSavedAddresses && validation.field === 'address') setIsAddingNewAddress(true);
            return;
          }

          if (coupon.trim() && !couponApplied) {
            setSubmitError('Apply a valid promo code or clear the field.');
            return;
          }

          setSubmitError('');
          setSubmitting(true);
          try {
            const uid = await resolveCheckoutUserId(validation.cleanedPhone);
            setUserId(uid);

            const shopifyItems = await validateCartWithShopify(
              cartItems.map((item) => ({
                product_id: item.productId,
                name: item.name,
                price: item.price,
                qty: item.qty,
              })),
            );
            const shopifySubtotal = shopifyItems.reduce((sum, item) => sum + item.price * item.qty, 0);
            const shopifyTotal = shopifySubtotal + delivery;

            const payPhone = normalizePhone(phone);
            const result = await initPayuCheckout(
              {
                customer_name: validation.customerName,
                address: validation.fullAddress,
                user_id: uid,
                address_id: selectedAddressId ?? undefined,
                ...(payPhone ? { phone: payPhone } : {}),
                items: shopifyItems,
                subtotal: shopifySubtotal,
                delivery,
                total: shopifyTotal,
                coupon: couponApplied ? coupon.trim() : undefined,
              },
              token,
            );

            redirectToPayuCheckout(result.txnid);
          } catch (err) {
            setSubmitError(err instanceof Error ? err.message : 'Checkout failed');
            setSubmitting(false);
          }
        }}
      >
        <section className="checkout-col">
          {(addressesLoading || authAddressesLoading) && (
            <article className="checkout-card">
              <p className="checkout-offer-note">Loading your saved addresses…</p>
            </article>
          )}

          {showSavedAddressPicker && (
            <article className="checkout-card">
              <header className="checkout-card__head">
                <p className="checkout-card__title">
                  <MapPin size={16} /> Saved Addresses
                </p>
              </header>
              {(isLoggedIn || isReturningUser) && (
                <div className="checkout-welcome">
                  <p>
                    Welcome back{name ? `, ${name}` : ''}! Select where you want your order delivered.
                  </p>
                </div>
              )}
              <div className="checkout-addr-list">
                {savedAddresses.map((addr) => {
                  const parts = formatAddressParts(addr);
                  const isSelected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      className={`checkout-addr-card${isSelected ? ' is-active' : ''}`}
                      onClick={() => selectSavedAddress(addr)}
                      aria-pressed={isSelected}
                    >
                      <div className="checkout-addr-card__head">
                        <span className="checkout-addr-card__label">{addr.label || 'Home'}</span>
                        <div className="checkout-addr-card__badges">
                          {addr.is_default && (
                            <span className="checkout-addr-card__badge">Default</span>
                          )}
                          {isSelected && (
                            <span className="checkout-addr-card__check" aria-hidden="true">
                              <Check size={14} strokeWidth={2.5} />
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="checkout-addr-card__line">{parts.line1}</p>
                      {parts.locality && (
                        <p className="checkout-addr-card__locality">{parts.locality}</p>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="checkout-addr-card checkout-addr-card--add"
                  onClick={startNewAddress}
                >
                  <span className="checkout-addr-card--add-icon" aria-hidden="true">
                    <Plus size={20} strokeWidth={2.5} />
                  </span>
                  <span className="checkout-addr-card--add-text">Add a new delivery address</span>
                </button>
              </div>
            </article>
          )}

          {showSavedAddressPicker && selectedAddressId && addressSummary && (
            <article className="checkout-card checkout-card--deliver">
              <header className="checkout-card__head">
                <p className="checkout-card__title">
                  <MapPin size={16} /> Deliver to
                </p>
              </header>
              <div className="checkout-deliver-summary">
                <div className="checkout-deliver-summary__icon" aria-hidden="true">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="checkout-deliver-summary__name">{name || 'Customer'}</p>
                  <p className="checkout-deliver-summary__text">{addressSummary}</p>
                </div>
              </div>
            </article>
          )}

          {(showAddressForm || !hasSavedAddresses) && (
            <article className="checkout-card">
              <header className="checkout-card__head">
                <p className="checkout-card__title">
                  <MapPin size={16} />{' '}
                  {showAddressForm && hasSavedAddresses ? 'New delivery address' : 'Delivery details'}
                </p>
                {showAddressForm && hasSavedAddresses && (
                  <button
                    type="button"
                    className="checkout-chip"
                    onClick={() => {
                      setIsAddingNewAddress(false);
                      const preferred =
                        savedAddresses.find((a) => a.id === selectedAddressId) ??
                        savedAddresses.find((a) => a.is_default) ??
                        savedAddresses[0];
                      if (preferred) selectSavedAddress(preferred);
                    }}
                  >
                    Use saved address
                  </button>
                )}
              </header>
              <div className="checkout-form">
                <label>
                  Full Name
                  <input value={name} onChange={(e) => setName(e.target.value)} required />
                </label>
                {phoneFieldBlock}
                <label>
                  Address label <span className="checkout-optional">(optional)</span>
                  <input
                    value={addressLabel}
                    onChange={(e) => setAddressLabel(e.target.value)}
                    placeholder="Home, Office…"
                  />
                </label>
                <label>
                  Address Line
                  <input
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House no., street, area"
                    required
                  />
                </label>
                <label>
                  City
                  <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Bengaluru" required />
                </label>
                <label>
                  State
                  <select value={stateName} onChange={(e) => setStateName(e.target.value)} required>
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  PIN Code
                  <input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    maxLength={6}
                    required
                  />
                </label>

                <button
                  type="button"
                  className="checkout-save-address"
                  onClick={() => void handleSaveAddress()}
                  disabled={savingAddress}
                >
                  {savingAddress ? 'Saving…' : 'Save address'}
                </button>
                {saveAddressError && (
                  <p className="checkout-alert checkout-alert--error">{saveAddressError}</p>
                )}
                {saveAddressSuccess && (
                  <p className="checkout-alert checkout-alert--success">{saveAddressSuccess}</p>
                )}
              </div>
            </article>
          )}

          {!showAddressForm && hasSavedAddresses && (
            <article className="checkout-card">
              <header className="checkout-card__head">
                <p className="checkout-card__title">Contact details</p>
              </header>
              <div className="checkout-form checkout-form--compact">
                <label>
                  Full Name
                  <input value={name} onChange={(e) => setName(e.target.value)} required />
                </label>
                {phoneFieldBlock}
              </div>
            </article>
          )}
        </section>

        <section className="checkout-col">
          <article className="checkout-card">
            <header className="checkout-card__head">
              <p className="checkout-card__title">
                <CreditCard size={16} /> Payment
              </p>
            </header>
            <p className="checkout-offer-note">Pay securely online via PayU.</p>
          </article>

          <article className="checkout-card">
            <header className="checkout-card__head">
              <p className="checkout-card__title">Coupons & Offers</p>
            </header>
            <div className="checkout-coupon">
              <input
                placeholder="Enter promo code (up to 6 chars)"
                value={coupon}
                maxLength={6}
                onChange={(e) => {
                  setCoupon(normalizeCouponInput(e.target.value));
                  setCouponError('');
                  setCouponApplied(false);
                }}
              />
              <button type="button" onClick={handleApplyCoupon} disabled={!canApplyCoupon}>
                Apply
              </button>
            </div>
            {couponError && (
              <p className="checkout-offer-note" style={{ color: '#dc2626' }}>
                {couponError}
              </p>
            )}
            {couponApplied && !couponError && (
              <p className="checkout-offer-note" style={{ color: '#16a34a' }}>
                Promo code applied.
              </p>
            )}
            {!couponError && !couponApplied && !coupon.trim() && (
              <p className="checkout-offer-note">Enter a promo code and tap Apply.</p>
            )}
          </article>
        </section>

        <aside className="checkout-col">
          <article className="checkout-card">
            <header className="checkout-card__head">
              <p className="checkout-card__title">Order Items</p>
              <span className="checkout-card__meta">{totalQty} item(s)</span>
            </header>
            <div className="checkout-lines">
              {cartItems.map((item) => (
                <div key={item.productId} className="checkout-line">
                  <span>{item.name}</span>
                  <strong>
                    {item.qty} × ₹{formatInr(item.price)}
                  </strong>
                </div>
              ))}
            </div>

            <div className="cart-summary__row">
              <span>Subtotal</span>
              <strong>₹{formatInr(subtotal)}</strong>
            </div>
            <div className="cart-summary__row">
              <span>Delivery charges</span>
              <strong>{delivery === 0 ? 'FREE' : `₹${formatInr(delivery)}`}</strong>
            </div>
            <div className="cart-summary__row cart-summary__row--total">
              <span>Total Payable</span>
              <strong>₹{formatInr(total)}</strong>
            </div>

            {submitError && (
              <p className="checkout-offer-note" style={{ color: '#dc2626' }}>
                {submitError}
              </p>
            )}
            <button type="submit" className="cart-summary__cta cart-summary__cta--in-card" disabled={submitting}>
              {submitting ? 'Processing…' : `Pay ₹${formatInr(total)}`}
            </button>
            <Link href={ROUTES.cart} className="checkout-back-link">
              Back to cart
            </Link>
          </article>
        </aside>
      </form>
    </section>
    </>
  );
}
