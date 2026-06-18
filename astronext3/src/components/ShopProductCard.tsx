'use client';

import { useState } from 'react';
import { Heart, Minus, Plus, ShoppingCart } from 'lucide-react';
import { formatRs } from '@/lib/formatInr';

export type ShopProductCardProps = {
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  image?: string;
  iconText?: string;
  iconBg?: string;
  themeIndex?: number;
  inStock?: boolean;
  cartQty?: number;
  onAddToCart: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onSelect?: () => void;
};

export default function ShopProductCard({
  name,
  category,
  price,
  originalPrice,
  image,
  iconText,
  iconBg,
  themeIndex = 0,
  inStock = true,
  cartQty = 0,
  onAddToCart,
  onIncrement,
  onDecrement,
  onSelect,
}: ShopProductCardProps) {
  const [saved, setSaved] = useState(false);
  const theme = (themeIndex % 4) + 1;
  const sideLabel = name.length > 48 ? `${name.slice(0, 46)}…` : name;

  const imageStage = image ? (
    <img src={image} alt={name} className="shop-card__photo" loading="lazy" decoding="async" />
  ) : (
    <div className="shop-card__fallback" style={{ background: iconBg }}>
      <span aria-hidden>{iconText}</span>
    </div>
  );

  return (
    <article className={`shop-card shop-card--theme-${theme}`}>
      <button
        type="button"
        className={`shop-card__icon shop-card__icon--wish shop-card__icon--wish-top${saved ? ' is-active' : ''}`}
        aria-label={saved ? 'Remove from saved' : 'Save product'}
        aria-pressed={saved}
        onClick={() => setSaved((v) => !v)}
        suppressHydrationWarning
      >
        <Heart size={22} strokeWidth={2} fill={saved ? 'currentColor' : 'none'} />
      </button>

      <div className="shop-card__media">
        {onSelect ? (
          <button
            type="button"
            className="shop-card__img-btn"
            onClick={onSelect}
            aria-label={`View ${name}`}
            suppressHydrationWarning
          >
            <div className="shop-card__img">
              <div className="shop-card__img-stage">{imageStage}</div>
            </div>
          </button>
        ) : (
          <div className="shop-card__img">
            <div className="shop-card__img-stage">{imageStage}</div>
          </div>
        )}
      </div>

      <div className="shop-card__name" aria-hidden>
        <p>{sideLabel}</p>
      </div>

      <div className="shop-card__precis">
        <div className="shop-card__prices">
          {originalPrice != null && originalPrice > price ? (
            <span className="shop-card__preci shop-card__preci--before">{formatRs(originalPrice)}</span>
          ) : null}
          <span className="shop-card__preci shop-card__preci--now">{formatRs(price)}</span>
          {!inStock ? <span className="shop-card__stock">Out of stock</span> : null}
        </div>

        {cartQty > 0 ? (
          <div className="shop-card__qty-stepper" aria-label="Quantity">
            <button
              type="button"
              className="shop-card__qty-btn shop-card__qty-btn--minus"
              aria-label="Decrease quantity"
              onClick={onDecrement}
              suppressHydrationWarning
            >
              <Minus size={15} strokeWidth={2.5} aria-hidden />
            </button>
            <span className="shop-card__qty-value" aria-live="polite">
              {cartQty}
            </span>
            <button
              type="button"
              className="shop-card__qty-btn shop-card__qty-btn--plus"
              aria-label="Increase quantity"
              onClick={onIncrement}
              suppressHydrationWarning
            >
              <Plus size={15} strokeWidth={2.5} aria-hidden />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="shop-card__cart-btn"
            aria-label="Add to cart"
            disabled={!inStock}
            onClick={onAddToCart}
            suppressHydrationWarning
          >
            <ShoppingCart size={18} strokeWidth={2} aria-hidden />
            <span>Add</span>
          </button>
        )}
      </div>

      {onSelect ? (
        <button type="button" className="shop-card__title-btn" onClick={onSelect} suppressHydrationWarning>
          {name}
        </button>
      ) : (
        <p className="shop-card__title">{name}</p>
      )}
    </article>
  );
}
