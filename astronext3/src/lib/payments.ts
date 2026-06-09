export type CheckoutLineItem = {
  product_id: number;
  name: string;
  price: number;
  qty: number;
};

export type PayuInitPayload = {
  customer_name: string;
  address: string;
  phone?: string;
  email?: string;
  user_id?: string;
  address_id?: number;
  items: CheckoutLineItem[];
  subtotal: number;
  delivery: number;
  total: number;
  coupon?: string;
  payment_method?: 'payonline' | 'cod';
};

export type PayuFormField = { name: string; value: string };

export type PayuInitResponse = {
  order_id: number;
  txnid: string;
  payu_redirect?: string;
  payu_action?: string;
  payu_fields?: PayuFormField[];
};

export type OrderStatusResponse = {
  txnid: string;
  status: string;
  amount_inr: number;
  customer_name: string;
  mihpayid?: string | null;
  shopify_synced?: boolean;
};

export async function validateCartWithShopify(
  items: CheckoutLineItem[],
): Promise<CheckoutLineItem[]> {
  const res = await fetch('/api/shopify/validate-cart', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      items: items.map((i) => ({
        product_id: i.product_id,
        name: i.name,
        price: i.price,
        qty: i.qty,
      })),
    }),
  });
  if (!res.ok) {
    let detail = 'Could not validate cart with Shopify';
    try {
      const body = await res.json();
      if (typeof body.error === 'string') detail = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  const data = (await res.json()) as { items: CheckoutLineItem[] };
  return data.items;
}

export async function initPayuCheckout(
  payload: PayuInitPayload,
  accessToken?: string | null,
): Promise<PayuInitResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

  const res = await fetch('/api/payments/payu/init', {
    method: 'POST',
    headers,
    body: JSON.stringify({ payment_method: 'payonline', ...payload }),
  });
  if (!res.ok) {
    let detail = 'Payment initiation failed';
    try {
      const body = await res.json();
      detail = typeof body.detail === 'string' ? body.detail : detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
  return res.json() as Promise<PayuInitResponse>;
}

/** Redirect to PayU via same-origin proxy (phone only in server HTML, not JSON). */
export function redirectToPayuCheckout(txnid: string) {
  window.location.href = `/api/payments/payu/redirect/${encodeURIComponent(txnid)}`;
}

export async function fetchOrderStatus(txnid: string): Promise<OrderStatusResponse> {
  const res = await fetch(`/api/payments/orders/${encodeURIComponent(txnid)}`);
  if (!res.ok) {
    throw new Error('Order not found');
  }
  return res.json() as Promise<OrderStatusResponse>;
}

/** Retry Shopify sync for a paid order (no-op if already synced). */
export async function syncShopifyOrder(txnid: string): Promise<void> {
  const res = await fetch(`/api/payments/orders/${encodeURIComponent(txnid)}/sync-shopify`, {
    method: 'POST',
  });
  if (!res.ok) {
    let detail = 'Shopify sync failed';
    try {
      const body = await res.json();
      if (typeof body.detail === 'string') detail = body.detail;
    } catch {
      /* ignore */
    }
    throw new Error(detail);
  }
}

/** Auto-submit hidden form to PayU hosted checkout. */
export function redirectToPayu(action: string, fields: PayuFormField[]) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = action;
  form.style.display = 'none';

  for (const field of fields) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = field.name;
    input.value = field.value;
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();
}
