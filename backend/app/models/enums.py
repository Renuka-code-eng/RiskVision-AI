"""Domain enums aligned with PostgreSQL table constraints."""

from enum import Enum


class DataQualityStatus(str, Enum):
    VERIFIED = "verified"
    PROVISIONAL = "provisional"
    SAMPLE = "sample"
    STALE = "stale"


class RiskLevel(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    ELEVATED = "elevated"
    HIGH = "high"
    CRITICAL = "critical"


class MarketRegion(str, Enum):
    IN = "IN"
    US = "US"
    EU = "EU"
    APAC = "APAC"
    GLOBAL = "GLOBAL"


class TransactionType(str, Enum):
    BUY = "buy"
    SELL = "sell"
    DIVIDEND = "dividend"
    SPLIT = "split"
    FEE = "fee"
    DEPOSIT = "deposit"
    WITHDRAWAL = "withdrawal"


class ScenarioType(str, Enum):
    BULLISH = "bullish"
    BASE = "base"
    BEARISH = "bearish"
    MACRO_SHOCK = "macro_shock"
    CUSTOM = "custom"
    HISTORICAL = "historical"


class AlertSeverity(str, Enum):
    LOW = "low"
    MODERATE = "moderate"
    ELEVATED = "elevated"
    HIGH = "high"
    CRITICAL = "critical"
