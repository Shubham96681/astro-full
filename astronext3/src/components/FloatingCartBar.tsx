'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatInr } from '@/lib/formatInr';
import { ROUTES } from '@/routes/paths';

type FloatingCartBarProps = {
  itemCount: number;
  subtotal: number;
};

export default function FloatingCartBar({ itemCount, subtotal }: FloatingCartBarProps) {
  const itemLabel = itemCount === 1 ? '1 ITEM' : `${itemCount} ITEMS`;

  return (
    <div className="floating-cart-bar" role="status" aria-live="polite">
      <Link href={ROUTES.cart} className="floating-cart-bar__btn" aria-label="View cart">
        <span className="floating-cart-bar__summary">
          <span className="floating-cart-bar__count">{itemLabel}</span>
          <span className="floating-cart-bar__total">₹{formatInr(subtotal)}.00</span>
        </span>
        <span className="floating-cart-bar__action">
          <span className="floating-cart-bar__action-text">View Cart</span>
          <span className="floating-cart-bar__chevron" aria-hidden>
            <ChevronRight size={20} strokeWidth={2.5} />
          </span>
        </span>
      </Link>
    </div>
  );
}
