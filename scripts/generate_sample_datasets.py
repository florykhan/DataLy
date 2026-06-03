#!/usr/bin/env python3
"""Generate realistic sample CSVs for DataLy pipeline testing."""

from __future__ import annotations

import random
from datetime import datetime, timedelta
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "data_lake" / "raw" / "test"
N_SALES = 1200
N_CHURN = 1100
RNG = np.random.default_rng(42)
random.seed(42)


def _missing_mask(n: int, rate: float) -> np.ndarray:
    return RNG.random(n) < rate


def generate_sales() -> pd.DataFrame:
    countries = {
        "United States": ["New York", "Los Angeles", "Chicago", "Houston", "Seattle"],
        "United Kingdom": ["London", "Manchester", "Birmingham"],
        "Germany": ["Berlin", "Munich", "Hamburg"],
        "Canada": ["Toronto", "Vancouver", "Montreal"],
        "Australia": ["Sydney", "Melbourne", "Brisbane"],
        "France": ["Paris", "Lyon", "Marseille"],
    }
    categories = {
        "Electronics": ["Wireless Earbuds", "4K Monitor", "Mechanical Keyboard", "USB-C Hub"],
        "Apparel": ["Running Shoes", "Winter Jacket", "Denim Jeans", "Cotton T-Shirt"],
        "Home": ["Coffee Maker", "Desk Lamp", "Air Purifier", "Storage Bins"],
        "Sports": ["Yoga Mat", "Dumbbell Set", "Tennis Racket", "Hydration Pack"],
        "Beauty": ["Face Serum", "Shampoo Set", "Electric Toothbrush", "Sunscreen SPF50"],
    }
    payments = ["Credit Card", "PayPal", "Apple Pay", "Google Pay", "Debit Card"]
    genders = ["Female", "Male", "Non-binary", "Prefer not to say"]

    rows = []
    start = datetime(2023, 1, 1)
    for i in range(N_SALES):
        country = RNG.choice(list(countries.keys()))
        city = RNG.choice(countries[country])
        cat = RNG.choice(list(categories.keys()))
        product = RNG.choice(categories[cat])
        qty = int(RNG.integers(1, 6))
        unit = round(float(RNG.lognormal(3.8, 0.55)), 2)
        disc = float(np.clip(RNG.beta(2, 12) * 35, 0, 40))
        disc = round(disc, 1)
        revenue = round(qty * unit * (1 - disc / 100), 2)
        order_date = start + timedelta(days=int(RNG.integers(0, 730)))
        rows.append(
            {
                "order_id": f"ORD-{20230000 + i}",
                "order_date": order_date.strftime("%Y-%m-%d"),
                "country": country,
                "city": city,
                "product_category": cat,
                "product_name": product,
                "quantity": qty,
                "unit_price": unit,
                "revenue": revenue,
                "payment_method": RNG.choice(payments),
                "customer_age": int(RNG.integers(18, 75)),
                "customer_gender": RNG.choice(genders, p=[0.48, 0.48, 0.02, 0.02]),
                "discount_pct": disc,
            }
        )

    df = pd.DataFrame(rows)

    # Missing values (realistic patterns)
    m = _missing_mask(N_SALES, 0.04)
    df.loc[m, "customer_age"] = np.nan
    m = _missing_mask(N_SALES, 0.02)
    df.loc[m, "customer_gender"] = np.nan
    m = _missing_mask(N_SALES, 0.015)
    df.loc[m, "city"] = np.nan
    m = _missing_mask(N_SALES, 0.01)
    df.loc[m, "discount_pct"] = np.nan
    m = _missing_mask(N_SALES, 0.008)
    df.loc[m, "payment_method"] = np.nan

    # Occasional bad rows for cleaning detection
    idx = RNG.choice(N_SALES, size=5, replace=False)
    df.loc[idx[:2], "quantity"] = 0
    df.loc[idx[2:4], "unit_price"] = -1.5

    return df


def generate_churn() -> pd.DataFrame:
    countries = ["United States", "United Kingdom", "Germany", "Canada", "Brazil", "India"]
    subs = ["Free", "Basic", "Pro", "Enterprise"]
    sub_weights = [0.15, 0.35, 0.35, 0.15]

    rows = []
    start = datetime(2019, 6, 1)
    for i in range(N_CHURN):
        sub = RNG.choice(subs, p=sub_weights)
        base_spend = {"Free": 0, "Basic": 12, "Pro": 45, "Enterprise": 180}[sub]
        monthly = max(0, round(float(RNG.normal(base_spend, base_spend * 0.25 + 5)), 2))
        tickets = int(RNG.poisson(1.2 if sub != "Enterprise" else 2.5))
        last_login = int(RNG.integers(0, 120))
        age = int(RNG.integers(22, 68))
        contract = int(RNG.choice([1, 6, 12, 24], p=[0.1, 0.25, 0.45, 0.2]))
        pay_fail = int(RNG.poisson(0.35))

        churn_score = (
            0.35 * (last_login / 90)
            + 0.25 * min(tickets / 8, 1)
            + 0.2 * min(pay_fail / 3, 1)
            + (-0.15 if sub in ("Pro", "Enterprise") else 0.1)
            + (-0.1 if monthly > 50 else 0.15)
            + RNG.normal(0, 0.12)
        )
        churned = churn_score > 0.52  # ~25% churn rate (minority class)

        signup = start + timedelta(days=int(RNG.integers(0, 1700)))
        rows.append(
            {
                "customer_id": f"CUST-{100000 + i}",
                "signup_date": signup.strftime("%Y-%m-%d"),
                "subscription_type": sub,
                "monthly_spend": monthly,
                "support_tickets": tickets,
                "last_login_days_ago": last_login,
                "country": RNG.choice(countries),
                "age": age,
                "contract_length_months": contract,
                "payment_failures": pay_fail,
                "churned": churned,
            }
        )

    df = pd.DataFrame(rows)

    m = _missing_mask(N_CHURN, 0.05)
    df.loc[m, "age"] = np.nan
    m = _missing_mask(N_CHURN, 0.03)
    df.loc[m, "monthly_spend"] = np.nan
    m = _missing_mask(N_CHURN, 0.025)
    df.loc[m, "country"] = np.nan
    m = _missing_mask(N_CHURN, 0.02)
    df.loc[m, "last_login_days_ago"] = np.nan
    m = _missing_mask(N_CHURN, 0.015)
    df.loc[m, "contract_length_months"] = np.nan

    return df


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / ".gitkeep").touch(exist_ok=True)

    sales_path = OUT_DIR / "sales.csv"
    churn_path = OUT_DIR / "churn.csv"

    sales = generate_sales()
    churn = generate_churn()

    sales.to_csv(sales_path, index=False)
    churn.to_csv(churn_path, index=False)

    print("Generated sample datasets:")
    print(f"  {sales_path} ({len(sales):,} rows, {len(sales.columns)} columns)")
    print(f"  {churn_path} ({len(churn):,} rows, {len(churn.columns)} columns)")
    print(f"\nChurn rate: {churn['churned'].mean():.1%}")
    print(f"Sales revenue range: ${sales['revenue'].min():.2f} – ${sales['revenue'].max():.2f}")


if __name__ == "__main__":
    main()
