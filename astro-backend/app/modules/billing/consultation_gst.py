"""18% GST on consultation session fees — base amounts are pre-tax (rate card)."""

GST_RATE = 0.18


def consultation_gst_inr(base_inr: float) -> float:
    base = round(base_inr)
    total = round(base * (1 + GST_RATE))
    return float(total - base)


def consultation_total_inr(base_inr: float) -> float:
    return float(round(base_inr * (1 + GST_RATE)))
