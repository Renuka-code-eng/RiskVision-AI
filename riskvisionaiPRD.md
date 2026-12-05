# RISKVISION AI
# PRODUCT REQUIREMENTS DOCUMENT (PRD)

**Product Name:** RiskVision AI  
**Product Type:** AI-Powered Financial, Stock and Global Risk Intelligence Platform  
**Version:** 2.0  
**Document Status:** Development Specification  
**Target Platform:** Responsive Web Application  
**Primary Markets:** India and Global Markets  
**Primary Users:** Financial Analysts, Market Risk Analysts, Portfolio Managers, Equity Researchers and Investors  
**AI Integration:** OpenAI API (ChatGPT Models)  
**Tagline:** See Beyond the Market. Understand Every Risk.

---

# TABLE OF CONTENTS

1. Executive Summary
2. Product Vision and Objectives
3. Problem Statement
4. Target Users
5. Product Scope
6. Technology Stack
7. System Architecture
8. UI/UX Design Requirements
9. Application Navigation
10. Main Dashboard
11. Market Overview
12. Stock Analysis
13. AI Stock Intelligence
14. Global News and Event Intelligence
15. Political Risk
16. Geopolitical Risk
17. Climate and Environmental Risk
18. Company and Operational Risk
19. Portfolio Management
20. Portfolio Risk Analysis
21. Market Risk
22. Credit Risk
23. Liquidity Risk
24. Sector Analysis
25. Scenario Analysis
26. Stress Testing
27. Risk Reports
28. Watchlist
29. Alerts and Notifications
30. Authentication
31. Settings
32. Financial Calculation Engine
33. OpenAI API Integration
34. External Data Integrations
35. Database Requirements
36. Backend API Requirements
37. AI Processing Workflow
38. Risk Scoring Framework
39. Security and Privacy
40. Non-Functional Requirements
41. User Workflows
42. Development Phases
43. MVP Requirements
44. Acceptance Criteria
45. Testing Requirements
46. Future Scope
47. Project Differentiation
48. Project Success Metrics
49. Important Product Rules
50. Final Product Vision

---

# 1. EXECUTIVE SUMMARY

## 1.1 Product Overview

RiskVision AI is an intelligent financial and global risk intelligence platform designed to analyze stocks, financial markets, companies, investment portfolios and global developments.

The platform combines traditional financial analysis with AI-powered intelligence.

Unlike traditional stock market applications that primarily display stock prices, charts and investment performance, RiskVision AI will analyze the different factors that influence stock performance.

These factors include:

- Historical stock performance.
- Financial statements and company fundamentals.
- Stock volatility and stability.
- Market and economic conditions.
- Interest rates and inflation.
- Financial and corporate news.
- Political developments.
- Geopolitical conflicts.
- Climate change and natural disasters.
- Regulatory changes.
- Company financial health.
- Corporate governance.
- Global supply chain disruptions.
- Industry and sector developments.

The platform will integrate the OpenAI API to provide intelligent explanations of financial information and global events.

Users can search for a company and understand:

1. How the stock performed historically.
2. Why its stock price increased or decreased.
3. How much the stock fluctuates.
4. Whether the company has financial or operational risks.
5. Which news events are positively or negatively affecting it.
6. How political and geopolitical developments could affect the company.
7. How climate and environmental events could affect its operations.
8. What potential opportunities and risks may emerge in the future.
9. How different hypothetical scenarios could affect its stock performance.

RiskVision AI aims to provide all these insights through one centralized web application.

## 1.2 Core Product Objectives

1. Monitor Indian and international financial markets.
2. Analyze individual stocks and company performance.
3. Understand historical stock price movements.
4. Calculate volatility, beta, Sharpe ratio and maximum drawdown.
5. Identify financial and operational risks.
6. Analyze positive and negative stock-related news.
7. Monitor political and geopolitical developments.
8. Analyze climate and environmental risks.
9. Identify company financial distress and governance concerns.
10. Use ChatGPT to explain complex financial information.
11. Generate evidence-based future outlook scenarios.
12. Calculate portfolio risk using quantitative methodologies.
13. Perform scenario analysis and stress testing.
14. Generate comprehensive stock and portfolio research reports.
15. Provide source-linked and timestamped risk intelligence.

## 1.3 Central Product Concept

The central concept of RiskVision AI is:

**Stock + Financial Data + News + Global Events + Risk Analytics + Artificial Intelligence = Comprehensive Stock Intelligence.**

The platform should not simply tell users whether a stock is increasing or decreasing.

It should explain why it is moving, what risks are associated with it, which external developments may influence it and what possible future scenarios could emerge.

## 1.4 Product Vision

Build a centralized financial intelligence platform that helps users understand the relationship between stock performance, company fundamentals, financial markets and global developments.

---

# 2. PRODUCT VISION AND OBJECTIVES

## 2.1 Primary Vision

Create a platform that transforms complex financial and global information into understandable, evidence-based stock and risk intelligence.

## 2.2 Product Goals

- Provide complete stock research.
- Explain historical stock performance.
- Identify financial weaknesses and strengths.
- Connect global events with potentially affected stocks.
- Explain positive and negative news impacts.
- Generate scenario-based future outlooks.
- Provide quantitative financial risk measurements.
- Support portfolio risk management.
- Make complex financial concepts understandable through AI.

## 2.3 Core Product Principles

1. Accuracy over speculation.
2. Evidence over unsupported AI opinions.
3. Transparency in financial calculations.
4. Clear separation between facts and AI-generated analysis.
5. Reliable data sources.
6. Explainable risk assessments.
7. No guaranteed stock predictions.
8. User privacy and data security.

---

# 3. PROBLEM STATEMENT

Financial markets are influenced by multiple interconnected factors.

Examples:

- Rising interest rates can affect banking stocks and bond valuations.
- Inflation can reduce consumer purchasing power and increase company expenses.
- Political instability can create uncertainty in financial markets.
- International conflicts can disrupt energy supplies and international trade.
- Natural disasters can affect agriculture, insurance and infrastructure companies.
- Corporate fraud allegations can negatively influence company valuations.
- Increasing debt can create financial distress.
- Higher volatility can expose investment portfolios to larger losses.
- Regulatory changes can affect the profitability of entire industries.

Traditional stock platforms frequently display these developments separately.

Users may need multiple applications to understand the complete situation.

RiskVision AI addresses this problem by integrating financial market analytics, news intelligence, global event monitoring and AI-powered explanations.

---

# 4. TARGET USERS

## 4.1 Primary Users

### Market Risk Analysts

- Monitor market volatility.
- Calculate Value at Risk.
- Analyze portfolio exposure.
- Perform stress testing.
- Monitor market risk indicators.

### Financial Analysts

- Analyze company fundamentals.
- Study financial statements.
- Monitor economic developments.
- Evaluate sector risks.
- Understand company financial health.

### Portfolio Managers

- Monitor portfolio performance.
- Analyze asset allocation.
- Understand portfolio concentration.
- Identify potential risk exposures.
- Perform scenario analysis.

### Equity Researchers

- Research individual stocks.
- Analyze historical performance.
- Study company fundamentals.
- Monitor corporate developments.
- Generate stock research reports.

## 4.2 Secondary Users

- Independent investors.
- Finance students.
- Economic researchers.
- Investment researchers.
- Financial institutions.
- Academic researchers.

---

# 5. PRODUCT SCOPE

The platform will contain the following modules.

| Module | Primary Purpose |
|---|---|
| Dashboard | Overall financial and global risk overview |
| Market Overview | Indian and international market monitoring |
| Stock Analysis | Complete individual stock research |
| AI Stock Intelligence | ChatGPT-powered stock analysis |
| Global News | Financial and global news monitoring |
| Political Risk | Political and regulatory risk analysis |
| Geopolitical Risk | International conflicts and tensions |
| Climate Risk | Environmental and natural disaster risks |
| Company Risk | Corporate and operational risk |
| Sector Analysis | Industry and sector performance |
| Portfolio Management | Investment portfolio management |
| Portfolio Risk | Portfolio risk measurement |
| Market Risk | VaR, Expected Shortfall and volatility |
| Credit Risk | Borrower and counterparty risk |
| Liquidity Risk | Market and funding liquidity |
| Scenario Analysis | Hypothetical financial scenarios |
| Stress Testing | Extreme market condition analysis |
| Risk Reports | Comprehensive report generation |
| Watchlist | Monitoring selected stocks and events |
| Alerts | Risk notifications |
| Settings | Account and application configuration |

---

# 6. TECHNOLOGY STACK

## 6.1 Frontend

- React.js
- Vite
- TypeScript
- Tailwind CSS
- Shadcn UI
- Lucide React

## 6.2 Backend

- Python
- FastAPI
- Pydantic

## 6.3 Database

- Supabase
- PostgreSQL
- Supabase Authentication
- Supabase Row Level Security

## 6.4 Financial Data Processing

- Pandas
- NumPy
- SciPy

## 6.5 Data Visualization

- Recharts
- TradingView Lightweight Charts
- Plotly

## 6.6 Artificial Intelligence

- OpenAI API
- ChatGPT models
- Retrieval-Augmented Generation (RAG)
- Structured AI responses
- Prompt engineering

## 6.7 Machine Learning

- Scikit-learn
- Statistical analysis
- Anomaly detection
- Optional forecasting models

## 6.8 Development Tools

- Antigravity IDE
- Visual Studio Code
- Git
- GitHub
- Postman
- Supabase Dashboard

## 6.9 Deployment

Frontend:
- Vercel or another suitable static frontend hosting provider.

Backend:
- Render, Railway or another suitable Python hosting provider.

Database:
- Supabase PostgreSQL.

Deployment providers must be selected according to current free-tier limits, application requirements and usage costs.

---

# 7. SYSTEM ARCHITECTURE

## 7.1 High-Level Architecture

User Interface
↓
React Frontend
↓
FastAPI Backend
↓
Application Services
↓
Financial Risk Engine / AI Intelligence Engine / Data Processing Engine
↓
Supabase PostgreSQL
↓
External Data Providers and OpenAI API
↓
Processed Results
↓
Frontend Visualization

## 7.2 Architecture Components

### Frontend Layer

Responsible for:

- Displaying application pages.
- Handling user interactions.
- Rendering charts and tables.
- Sending API requests.
- Displaying AI responses.
- Managing application navigation.

### Backend Layer

Responsible for:

- Authentication verification.
- API request processing.
- Financial calculations.
- Data validation.
- External API communication.
- AI orchestration.
- Risk analysis.
- Report generation.

### Database Layer

Responsible for storing:

- User profiles.
- Portfolio information.
- Stock reference data.
- Historical prices.
- News metadata.
- Risk assessments.
- Alerts.
- Reports.
- Saved scenarios.

### AI Intelligence Layer

Responsible for:

- Stock explanations.
- News impact analysis.
- Financial interpretation.
- Risk summaries.
- Global event analysis.
- Scenario explanations.
- Future outlook generation.

### External Data Layer

Responsible for retrieving:

- Market prices.
- Financial statements.
- Economic indicators.
- News.
- Political developments.
- Climate information.
- Company announcements.

---

# 8. UI/UX DESIGN REQUIREMENTS

## 8.1 Design Direction

The interface must follow a premium institutional fintech design.

Design inspiration:

- Bloomberg-style financial information density.
- TradingView-style charts.
- Modern enterprise SaaS dashboards.

The interface must be:

- Professional.
- Modern.
- Clean.
- Consistent.
- Responsive.
- Information-rich.
- Easy to understand.

## 8.2 Color Palette

| Element | Color |
|---|---|
| Main Background | #080D17 |
| Sidebar | #0B1220 |
| Card Background | #111B2B |
| Secondary Card | #172338 |
| Primary Blue | #3B82F6 |
| Cyan | #06B6D4 |
| Positive | #10B981 |
| Negative | #EF4444 |
| Warning | #F59E0B |
| Primary Text | #F8FAFC |
| Secondary Text | #94A3B8 |
| Borders | #263449 |

## 8.3 Typography

Use Inter or a similar professional sans-serif font.

- Main headings: 22–28px.
- Section headings: 16–20px.
- Card headings: 13–15px.
- Main metrics: 24–32px.
- Table content: 12–14px.
- Supporting labels: 11–12px.

## 8.4 General Layout

### Left Sidebar

Contains:

- Application logo.
- Main navigation.
- Module categories.
- Collapsible navigation.
- Active page indicator.

### Top Navigation

Contains:

- Global search.
- Market selector.
- Currency selector.
- Date selector.
- Data update indicator.
- Notifications.
- User profile.
- Theme settings.

### Main Content

Contains:

- Page headings.
- Summary cards.
- Charts.
- Tables.
- Filters.
- Analytical panels.
- AI insights.

## 8.5 General UI Requirements

- Responsive layouts.
- Collapsible sidebar.
- Interactive charts.
- Professional tables.
- Loading skeletons.
- Empty states.
- Error handling.
- Confirmation dialogs.
- Toast notifications.
- Tooltips.
- Light and dark themes.
- Accessible color contrast.

---

# 9. APPLICATION NAVIGATION

The sidebar must contain the following navigation hierarchy.

### OVERVIEW

1. Dashboard

### MARKET INTELLIGENCE

2. Market Overview
3. Stock Analysis
4. Sector Analysis
5. Company Comparison

### PORTFOLIO

6. Portfolio Overview
7. Portfolio Risk
8. Exposure Analysis

### RISK INTELLIGENCE

9. Market Risk
10. Credit Risk
11. Liquidity Risk
12. Political Risk
13. Geopolitical Risk
14. Climate Risk
15. Company Risk

### INTELLIGENCE

16. Global News and Events
17. AI Stock Intelligence
18. AI Risk Intelligence

### ANALYTICS

19. Scenario Analysis
20. Stress Testing

### REPORTING

21. Risk Reports
22. Watchlist
23. Alerts and Notifications

### SYSTEM

24. Settings
25. Data Sources and Methodology

Each navigation item must open its own dedicated page.

---

# 10. MODULE 01 — MAIN DASHBOARD

## Purpose

Provide a centralized overview of financial markets, individual stock risks, global developments and portfolio conditions.

## 10.1 Header

Display:

- RiskVision AI branding.
- Dashboard title.
- Current date.
- Last successful data update.
- Market selection.
- Date range selection.
- Notifications.
- User profile.

## 10.2 Market Summary Cards

Display:

- NIFTY 50.
- SENSEX.
- BANK NIFTY.
- S&P 500.
- NASDAQ.
- VIX.

Each card must display:

- Index name.
- Current value.
- Absolute change.
- Percentage change.
- Positive or negative indicator.
- Miniature trend chart.
- Market status.
- Data timestamp.

## 10.3 Risk Score Cards

Create indicators for:

1. Overall Market Risk.
2. Global Economic Risk.
3. Political Risk.
4. Geopolitical Risk.
5. Climate Risk.

Each indicator must display:

- Risk score from 0 to 100.
- Risk classification.
- Previous score.
- Score movement.
- Last updated time.
- Methodology reference.

Risk classification:

| Score | Category |
|---|---|
| 0–20 | Very Low |
| 21–40 | Low |
| 41–60 | Moderate |
| 61–80 | High |
| 81–100 | Critical |

## 10.4 Market Performance Chart

Features:

- Interactive line chart.
- Index selection.
- Multiple index comparison.
- Historical date filters.
- Hover information.
- Zoom functionality.

Time filters:

1D, 1W, 1M, 3M, 6M, 1Y and 5Y.

## 10.5 Sector Risk Heatmap

Display:

- Banking.
- Information Technology.
- Pharmaceuticals.
- Energy.
- Automobile.
- FMCG.
- Metals.
- Financial Services.

The heatmap must support:

- Sector performance.
- Sector volatility.
- Sector risk.
- Percentage change.

The currently selected metric must always be identified.

## 10.6 Recent Risk Events

Table columns:

- Event name.
- Category.
- Country.
- Affected sector.
- Severity.
- Potential impact.
- Event date.
- Source.

## 10.7 Recent Risk Alerts

Display:

- Alert title.
- Risk category.
- Severity.
- Related asset.
- Time.
- Alert status.

## 10.8 AI Daily Intelligence Summary

Provide a short AI-generated market summary.

Include:

- Important market movements.
- Major positive developments.
- Major negative developments.
- Important economic developments.
- Political and geopolitical events.
- Important climate events.
- Potentially affected companies and sectors.

Every important statement must have supporting information or source references.

## 10.9 Dashboard Interactions

- Clicking an index opens Market Overview.
- Clicking a stock opens Stock Analysis.
- Clicking a risk card opens the relevant risk module.
- Clicking a sector opens Sector Analysis.
- Clicking an event opens event details.
- Clicking an alert opens its details.

---

# 11. MODULE 02 — MARKET OVERVIEW

## Purpose

Monitor Indian and international financial markets.

## 11.1 Market Categories

1. Indian Markets.
2. US Markets.
3. European Markets.
4. Asian Markets.
5. Currency Markets.
6. Commodity Markets.
7. Bond Markets.

## 11.2 Required Indicators

- Major stock indices.
- Exchange rates.
- Gold prices.
- Crude oil prices.
- Government bond yields.
- Interest rates.
- Inflation indicators.
- Market volatility.
- Economic growth indicators.

## 11.3 Charts

- Index performance.
- Currency movement.
- Commodity price movement.
- Bond yield curves.
- Volatility trends.

## 11.4 Filters

- Country.
- Market.
- Asset category.
- Date range.
- Currency.

## 11.5 Data Requirements

Display:

- Latest available value.
- Percentage change.
- Provider.
- Timestamp.
- Currency.
- Data freshness status.

---

# 12. MODULE 03 — STOCK ANALYSIS

## Purpose

Provide a comprehensive analysis of an individual stock.

This is one of the most important modules in RiskVision AI.

## 12.1 Stock Search

Allow users to search by:

- Company name.
- Stock symbol.
- Exchange.
- Country.

Examples:

Indian stocks:

- Reliance Industries.
- HDFC Bank.
- ICICI Bank.
- Infosys.
- TCS.
- Sun Pharma.

International stocks:

- Apple.
- NVIDIA.
- Microsoft.
- Amazon.
- Alphabet.
- Tesla.

The search results must identify the correct exchange and ticker.

## 12.2 Stock Overview

Display:

- Company name.
- Stock symbol.
- Exchange.
- Country.
- Sector.
- Industry.
- Current stock price.
- Daily change.
- Percentage change.
- Market capitalization.
- 52-week high.
- 52-week low.
- Average trading volume.
- Currency.
- Last updated time.

Actions:

- Add to Watchlist.
- Create Alert.
- Compare Stock.
- Ask AI.
- Generate Report.

## 12.3 Historical Price Analysis

Create an interactive stock price chart.

Filters:

- 1D.
- 1W.
- 1M.
- 3M.
- 6M.
- 1Y.
- 3Y.
- 5Y.
- Maximum available period.

Chart types:

- Line chart.
- Candlestick chart.
- Volume chart.

Additional features:

- Benchmark comparison.
- Peer comparison.
- Historical performance.
- Price return.
- Total return when adjusted data is available.
- Drawdown visualization.

## 12.4 Historical Performance Analysis

Calculate:

- Daily returns.
- Weekly returns.
- Monthly returns.
- Annual returns.
- Cumulative returns.
- CAGR.
- Historical volatility.
- Rolling volatility.
- Maximum drawdown.
- Beta.
- Sharpe ratio.

Show the selected observation period and calculation assumptions.

## 12.5 Stock Volatility Analysis

Display:

- Daily volatility.
- Annualized volatility.
- Rolling volatility.
- Standard deviation.
- Historical volatility trend.
- Benchmark volatility comparison.

Provide explanations of whether volatility is increasing or decreasing.

## 12.6 Stock Stability Analysis

Classify historical volatility as:

- Relatively Stable.
- Moderately Volatile.
- Highly Volatile.

Display:

- Volatility measurement.
- Observation period.
- Benchmark comparison.
- Maximum drawdown.
- Supporting explanation.

Important:

Historical stability must never be presented as a guarantee of future safety.

## 12.7 Company Financial Fundamentals

### Income Statement

- Revenue.
- Gross profit.
- Operating profit.
- Net income.
- Earnings per share.
- Profit margins.

### Balance Sheet

- Total assets.
- Total liabilities.
- Total debt.
- Shareholders' equity.
- Cash and cash equivalents.

### Cash Flow

- Operating cash flow.
- Investing cash flow.
- Financing cash flow.
- Free cash flow.

### Financial Ratios

- P/E ratio.
- P/B ratio.
- EPS.
- ROE.
- ROA.
- Debt-to-equity ratio.
- Current ratio.
- Quick ratio.
- Interest coverage.
- Net profit margin.

Display financial period, units, currency and source.

## 12.8 Company Financial Health

Analyze:

- Revenue growth.
- Profitability.
- Debt levels.
- Cash flow.
- Liquidity.
- Operational efficiency.
- Financial stability.

Identify potential weaknesses and strengths.

## 12.9 Stock Risk Summary

Display separate assessments for:

- Market risk.
- Financial risk.
- Volatility risk.
- Liquidity risk.
- Valuation risk.
- Regulatory risk.
- Operational risk.
- Governance risk.
- News-related risk.
- Political risk.
- Geopolitical risk.
- Climate risk.

## 12.10 AI Stock Insights

The AI assistant must explain:

- How the stock performed historically.
- Why the stock price increased.
- Why the stock price decreased.
- Major financial developments.
- Changes in volatility.
- Important company announcements.
- Positive news.
- Negative news.
- Financial weaknesses.
- Future opportunities.
- Potential risks.

## 12.11 Stock Analysis Page Layout

Recommended page structure:

1. Stock overview header.
2. Price and performance chart.
3. Key financial metrics.
4. Historical performance.
5. Volatility and stability analysis.
6. Financial fundamentals.
7. Financial health assessment.
8. News and event timeline.
9. Political and geopolitical exposure.
10. Climate exposure.
11. Company risk assessment.
12. AI stock intelligence.
13. Future outlook.
14. Sources and methodology.

---

# 13. MODULE 04 — AI STOCK INTELLIGENCE

## Purpose

Integrate the OpenAI ChatGPT API to provide intelligent stock research and comprehensive financial explanations.

This module is the central differentiating feature of RiskVision AI.

## 13.1 AI Assistant Interface

Create a conversational AI interface.

UI components:

- Chat interface.
- Message input field.
- Send button.
- New conversation.
- Conversation history.
- Suggested questions.
- Selected stock indicator.
- Selected date range.
- AI response area.
- Source references.
- Loading indicator.
- Error handling.
- Copy response.
- Generate report.

## 13.2 AI Stock Research Capabilities

The assistant must analyze:

### A. Historical Performance

Questions:

- How has this stock performed?
- What was its highest historical price?
- What was its largest historical decline?
- How has it performed compared with its benchmark?
- Has volatility increased?
- What were the major periods of growth and decline?

### B. Current Stock Performance

Questions:

- Why is this stock increasing?
- Why is this stock falling?
- What factors are influencing its current performance?
- Is the stock outperforming its sector?
- What important developments are affecting it?

### C. Financial Health

Analyze:

- Revenue growth.
- Profit margins.
- Debt levels.
- Cash flow.
- EPS.
- ROE.
- ROA.
- Valuation ratios.

Explain financial strengths and weaknesses.

### D. Stock-Related News

Analyze news related to the selected company.

Identify:

- Positive news.
- Negative news.
- Neutral news.
- Important announcements.
- Earnings results.
- Management changes.
- Regulatory investigations.
- Corporate controversies.
- Product launches.
- Business expansions.
- Mergers and acquisitions.

Explain how each event could influence the stock.

### E. Political Risk

Analyze:

- Elections.
- Government policies.
- Tax reforms.
- Import/export restrictions.
- Government regulations.
- Sanctions.
- Political instability.
- Government interventions.

Explain potential effects on the selected company.

### F. Geopolitical Risk

Analyze:

- International conflicts.
- Border tensions.
- Trade wars.
- Economic sanctions.
- Diplomatic disputes.
- Energy supply disruptions.
- Supply chain disruptions.
- International trade restrictions.

Explain possible effects on:

- Company revenue.
- Operating costs.
- Commodity prices.
- Currency exposure.
- Supply chains.
- Stock valuation.

### G. Climate Risk

Analyze:

- Floods.
- Droughts.
- Cyclones.
- Wildfires.
- Earthquakes.
- Extreme temperatures.
- Water scarcity.
- Environmental regulations.
- Carbon policies.

Explain potential effects on:

- Company infrastructure.
- Manufacturing.
- Agriculture.
- Insurance.
- Transportation.
- Energy.
- Supply chains.
- Operating expenses.

### H. Company Risk

Analyze:

- High debt.
- Financial distress.
- Corporate fraud allegations.
- Accounting irregularities.
- Regulatory investigations.
- Management controversies.
- Governance problems.
- Cybersecurity incidents.
- Bankruptcy developments.
- Supply chain disruptions.

Clearly distinguish allegations from confirmed information.

## 13.3 Future Stock Outlook

The AI must provide a scenario-based outlook.

### Bullish Scenario

Explain:

- Potential positive catalysts.
- Improving financial performance.
- Favorable industry conditions.
- Positive economic developments.
- Potential business opportunities.

### Base Scenario

Explain:

- Expected continuation of current conditions under stated assumptions.
- Existing business performance.
- Current financial risks.
- Important variables that may influence performance.

### Bearish Scenario

Explain:

- Potential negative catalysts.
- Financial deterioration.
- Increasing debt.
- Economic slowdown.
- Political uncertainty.
- Geopolitical disruptions.
- Climate-related disruption.
- Regulatory pressure.

Each scenario must contain:

- Time horizon.
- Main assumptions.
- Supporting indicators.
- Potential positive effects.
- Potential negative effects.
- Confidence or uncertainty.
- Sources.

Important:

The platform must not generate guaranteed future stock prices or present hypothetical scenarios as confirmed predictions.

## 13.4 AI Response Format

Every detailed stock analysis should contain:

1. Executive Summary.
2. Historical Performance.
3. Current Performance.
4. Financial Health.
5. Important News.
6. Positive Developments.
7. Negative Developments.
8. Political Risk.
9. Geopolitical Risk.
10. Climate Risk.
11. Company Risk.
12. Market Risk.
13. Future Outlook.
14. Bullish Scenario.
15. Base Scenario.
16. Bearish Scenario.
17. Key Indicators to Monitor.
18. Supporting Sources.
19. Limitations and Uncertainty.

## 13.5 AI Insight Cards

Each insight card should display:

- Insight title.
- Risk category.
- Related company.
- Related sector.
- Positive or negative impact.
- Risk severity.
- Confidence level.
- Event date.
- Supporting source.

## 13.6 AI Suggested Questions

Provide suggested questions:

- Why is this stock falling?
- Why has this stock increased recently?
- What are the major risks associated with this company?
- How stable is this stock?
- Is the company financially healthy?
- What positive news is affecting this stock?
- What negative news is affecting this stock?
- Could political developments affect this company?
- Could geopolitical tensions affect its business?
- How could climate change affect this company?
- What are the possible future scenarios?
- What happens if the market falls by 10%?

## 13.7 AI Source Requirements

Every important AI-generated factual claim must be supported by retrieved information.

The system must:

- Provide source name.
- Provide original article or disclosure link.
- Display publication date.
- Display retrieval date.
- Distinguish factual information from AI interpretation.
- Identify missing information.
- Avoid fabricated sources.

---

# 14. MODULE 05 — GLOBAL NEWS AND EVENT INTELLIGENCE

## Purpose

Centralize financial, political, geopolitical, environmental and company-related news.

## 14.1 News Categories

- Stock markets.
- Economy.
- Politics.
- Geopolitics.
- Climate.
- Corporate developments.
- Banking.
- Inflation.
- Interest rates.
- Commodities.
- Technology.
- Regulatory developments.

## 14.2 News Card

Every news item must include:

- Headline.
- Short description.
- Source.
- Publication date.
- Country.
- Category.
- Related companies.
- Related sectors.
- Sentiment.
- Evidence status.
- Original article link.

## 14.3 Sentiment Classification

- Positive.
- Negative.
- Neutral.

Sentiment must be separate from actual financial impact.

For example, a negative headline may have little financial significance for a particular company.

A neutral regulatory announcement may have a significant financial impact.

## 14.4 News Impact Analysis

For every important news item, explain:

1. What happened?
2. Why does it matter?
3. Which sectors may be affected?
4. Which companies may be affected?
5. Could the impact be positive or negative?
6. What are the possible financial consequences?
7. What is the expected time horizon?
8. What evidence supports the assessment?

## 14.5 News Filters

- Date.
- Country.
- Sector.
- Category.
- Sentiment.
- News source.
- Company.
- Risk severity.

## 14.6 Event Classification

Classify information as:

- Confirmed.
- Officially Announced.
- Reported.
- Alleged.
- Unverified.
- Hypothetical.

## 14.7 Event-to-Stock Relationship

The platform must connect important events to potentially affected companies.

Example:

An international conflict may disrupt crude oil supply.

Potential transmission:

Conflict → Supply disruption → Crude oil price increase → Higher input costs for oil-dependent industries → Potential financial impact on affected companies.

The AI should explain the relationship without claiming unsupported causation.

---

# 15. MODULE 06 — POLITICAL RISK

## Purpose

Understand how political developments and government decisions may influence financial markets and companies.

## 15.1 Events to Monitor

- Elections.
- Government policy changes.
- Tax reforms.
- Trade restrictions.
- Tariffs.
- Sanctions.
- Regulatory changes.
- Political instability.
- Government interventions.
- Public spending decisions.

## 15.2 Country Coverage

- India.
- United States.
- China.
- Russia.
- European Union.
- Middle East.
- Other major economies.

## 15.3 Political Risk Dashboard

Display:

- Country risk score.
- Political stability.
- Regulatory uncertainty.
- Trade policy risk.
- Government intervention risk.
- Recent developments.
- Potentially affected industries.

## 15.4 Event Analysis

Every event must contain:

- Event title.
- Description.
- Country.
- Event category.
- Publication date.
- Affected industries.
- Potentially affected companies.
- Positive or negative implications.
- Short-term implications.
- Long-term implications.
- Severity.
- Confidence.
- Supporting sources.

## 15.5 Visualizations

- Political risk world map.
- Country comparison.
- Political event timeline.
- Sector impact chart.

---

# 16. MODULE 07 — GEOPOLITICAL RISK

## Purpose

Monitor international developments that may affect financial markets, international trade, companies and investment portfolios.

## 16.1 Events

- International conflicts.
- Border tensions.
- Trade wars.
- Diplomatic disputes.
- Economic sanctions.
- Supply chain disruptions.
- Energy security concerns.
- International trade restrictions.

## 16.2 Analysis

Display:

- Event description.
- Countries involved.
- Event status.
- Affected industries.
- Commodity impact.
- Currency impact.
- Stock market implications.
- Potential company exposure.
- Severity.
- Supporting sources.

## 16.3 Impact Analysis

Example:

Geopolitical tensions may affect crude oil prices.

Potential consequences:

- Higher transportation expenses.
- Increased manufacturing costs.
- Inflationary pressure.
- Currency fluctuations.
- Reduced profit margins for some companies.
- Potential benefits for selected energy producers.

The analysis must consider whether a company is directly or indirectly exposed.

## 16.4 Visualizations

- Global geopolitical map.
- Country exposure.
- Event timeline.
- Commodity impact chart.
- Sector impact chart.

---

# 17. MODULE 08 — CLIMATE AND ENVIRONMENTAL RISK

## Purpose

Identify financial risks associated with climate change, environmental developments and natural disasters.

## 17.1 Events

- Floods.
- Droughts.
- Cyclones.
- Wildfires.
- Earthquakes.
- Extreme temperatures.
- Water scarcity.
- Environmental regulations.
- Carbon policies.
- Rising sea levels.

## 17.2 Risk Categories

### Physical Risk

Direct damage caused by environmental and climate events.

Examples:

- Flooding of manufacturing facilities.
- Agricultural crop losses.
- Infrastructure damage.
- Transportation disruption.
- Insurance claims.

### Transition Risk

Financial effects caused by changes in environmental regulations, technology and the transition to a low-carbon economy.

Examples:

- Carbon taxation.
- Emission restrictions.
- Environmental compliance expenses.
- Technology replacement.
- Changing customer demand.

## 17.3 Industry Coverage

- Agriculture.
- Banking.
- Insurance.
- Energy.
- Manufacturing.
- Transportation.
- Real Estate.
- Infrastructure.

## 17.4 Climate Risk Dashboard

Display:

- Climate risk score.
- Physical risk.
- Transition risk.
- Geographic exposure.
- Sector vulnerability.
- Potential financial impact.
- Data coverage.

## 17.5 Visualizations

- Global climate risk map.
- Climate event timeline.
- Sector exposure heatmap.
- Geographic risk distribution.

Clearly distinguish real disaster information from forecasts and hypothetical climate scenarios.

---

# 18. MODULE 09 — COMPANY AND OPERATIONAL RISK

## Purpose

Identify financial, governance and operational issues that may affect individual companies.

## 18.1 Risk Categories

- Corporate fraud allegations.
- Accounting irregularities.
- Management controversies.
- Regulatory investigations.
- Cybersecurity incidents.
- Supply chain disruptions.
- Corporate governance issues.
- High debt exposure.
- Financial distress.
- Bankruptcy developments.
- Litigation.
- Product recalls.

## 18.2 Company Risk Profile

Display:

- Company information.
- Financial health.
- Debt exposure.
- Profitability.
- Governance risk.
- Operational risk.
- Regulatory developments.
- News sentiment.
- Financial statement indicators.

## 18.3 Important Data Policy

Do not present allegations as confirmed facts.

Classify information as:

- Confirmed.
- Reported.
- Alleged.
- Unverified.

Provide sources and publication dates.

---

# 19. MODULE 10 — PORTFOLIO MANAGEMENT

## Purpose

Allow users to create and manage their investment portfolios.

## 19.1 Portfolio Creation

Users must be able to:

- Create portfolios.
- Name portfolios.
- Select base currency.
- Add stocks.
- Enter quantities.
- Enter average purchase prices.
- Record transaction dates.
- Edit holdings.
- Remove holdings.
- Maintain transaction history.

## 19.2 Portfolio Summary

Display:

- Total portfolio value.
- Initial investment.
- Total return.
- Unrealized profit/loss.
- Realized profit/loss where transaction data supports it.
- Number of holdings.
- Portfolio volatility.
- Portfolio beta.

## 19.3 Portfolio Allocation

Create a donut chart showing:

- Asset name.
- Allocation percentage.
- Market value.
- Profit/loss.

Allow users to switch between:

- Stock allocation.
- Sector allocation.
- Country allocation.
- Asset category allocation.
- Currency allocation.

## 19.4 Holdings Table

Columns:

- Asset.
- Symbol.
- Quantity.
- Average purchase price.
- Current price.
- Market value.
- Allocation.
- Daily change.
- Return.
- Volatility.
- VaR contribution.

## 19.5 Portfolio Risk Metrics

Calculate:

- Historical VaR.
- Parametric VaR.
- Expected Shortfall.
- Portfolio volatility.
- Portfolio beta.
- Sharpe ratio.
- Maximum drawdown.
- Correlation.
- Risk contribution.

All portfolio information must be associated with the authenticated user.

---

# 20. MODULE 11 — PORTFOLIO RISK ANALYSIS

## Purpose

Provide comprehensive risk analysis of user investment portfolios.

## 20.1 Risk Contribution

Display how much each holding contributes to overall portfolio risk.

Identify:

- Highest risk contributor.
- Lowest risk contributor.
- Concentration risk.
- Sector concentration.
- Country concentration.

## 20.2 Correlation Heatmap

Display correlation between portfolio assets.

Values:

- +1: Perfect positive correlation.
- 0: No linear correlation.
- -1: Perfect negative correlation.

Allow users to select observation periods.

## 20.3 Exposure Analysis

Display exposure by:

- Stock.
- Sector.
- Country.
- Asset category.
- Currency.
- Market.

## 20.4 AI Portfolio Explanation

Allow users to ask:

- Which stock contributes the most risk?
- What happens if the market falls by 10%?
- Which holdings have high correlation?
- Is my portfolio concentrated in one sector?
- Which assets contribute most to volatility?

The AI must use actual portfolio data retrieved from the backend and respect user permissions.

---

# 21. MODULE 12 — MARKET RISK

## Purpose

Measure potential financial losses resulting from market movements.

## 21.1 Main Components

1. Value at Risk.
2. Expected Shortfall.
3. Historical VaR.
4. Parametric VaR.
5. Monte Carlo VaR.
6. Volatility Analysis.
7. Sensitivity Analysis.
8. Correlation Analysis.
9. Market Exposure.

## 21.2 VaR Calculator

Inputs:

- Portfolio value.
- Confidence level.
- Time horizon.
- Historical observation period.
- Asset selection.

Confidence levels:

- 95%.
- 97.5%.
- 99%.

Outputs:

- Estimated VaR.
- Expected Shortfall.
- Return distribution.
- Potential loss.
- Calculation methodology.

Clearly explain that VaR estimates a loss threshold and does not represent the maximum possible loss.

## 21.3 Volatility Analysis

Include:

- Historical volatility.
- Rolling volatility.
- Annualized volatility.
- Volatility comparison.

## 21.4 Market Exposure

Display:

- Equity exposure.
- Currency exposure.
- Interest rate exposure.
- Commodity exposure.

---

# 22. MODULE 13 — CREDIT RISK

## Purpose

Identify potential financial losses associated with borrowers and counterparties.

## 22.1 Required Metrics

- Probability of Default (PD).
- Loss Given Default (LGD).
- Exposure at Default (EAD).
- Expected Credit Loss (ECL).

## 22.2 Credit Risk Dashboard

Display:

- Total credit exposure.
- Credit rating distribution.
- Default probability.
- Counterparty exposure.
- Credit risk trends.

## 22.3 Credit Risk Calculator

Inputs:

- PD.
- LGD.
- EAD.

Formula:

Expected Credit Loss = PD × LGD × EAD.

Use consistent decimal and monetary units.

Display the resulting estimate and assumptions.

---

# 23. MODULE 14 — LIQUIDITY RISK

## Purpose

Identify difficulties associated with buying, selling or funding financial assets.

## 23.1 Indicators

- Trading volume.
- Bid-ask spread.
- Market depth.
- Trading activity.
- Liquidity coverage ratio where relevant.
- Funding liquidity indicators.

## 23.2 Visualizations

- Trading volume trends.
- Liquidity risk heatmap.
- Bid-ask spread chart.
- Liquidity exposure by asset.

## 23.3 Risk Analysis

Identify assets with:

- Low trading volume.
- Wide bid-ask spreads.
- Reduced market depth.
- High liquidity sensitivity.

Do not display market depth or liquidity coverage metrics when reliable underlying data is unavailable.

---

# 24. MODULE 15 — SECTOR ANALYSIS

## Purpose

Analyze different industry sectors and understand how economic and global developments affect them.

## 24.1 Sector Categories

- Banking.
- Information Technology.
- Pharmaceuticals.
- Energy.
- Automobile.
- FMCG.
- Metals.
- Infrastructure.
- Financial Services.
- Real Estate.
- Agriculture.

## 24.2 Sector Dashboard

Display:

- Sector performance.
- Sector market capitalization.
- Sector volatility.
- Sector returns.
- Sector risk score.
- Leading stocks.
- Underperforming stocks.

## 24.3 Sector Risk Analysis

Analyze:

- Interest rate sensitivity.
- Inflation sensitivity.
- Currency exposure.
- Commodity dependence.
- Political exposure.
- Geopolitical exposure.
- Climate exposure.
- Regulatory exposure.

## 24.4 Sector Comparison

Allow users to compare multiple sectors across selected time periods.

---

# 25. MODULE 16 — SCENARIO ANALYSIS

## Purpose

Allow users to understand how hypothetical events could affect individual stocks and portfolios.

## 25.1 Available Scenarios

- NIFTY falls by 5%.
- NIFTY falls by 10%.
- NIFTY falls by 15%.
- Interest rates increase.
- Inflation increases.
- Oil prices increase.
- Currency depreciates.
- Global recession.
- Geopolitical tensions increase.
- Climate disaster.
- Company revenue decreases.
- Company operating costs increase.

## 25.2 User Inputs

- Portfolio or stock selection.
- Current value.
- Market shock.
- Interest rate change.
- Currency change.
- Volatility change.
- Time horizon.
- Asset selection.

## 25.3 Results

Display:

- Estimated financial impact.
- Potential losses.
- Asset-level impact.
- Sector-level impact.
- Risk score changes.
- Scenario comparison.

## 25.4 Scenario Management

Users must be able to:

- Create scenarios.
- Save scenarios.
- Edit assumptions.
- Compare scenarios.
- Delete scenarios.
- Export results.

Clearly label hypothetical assumptions.

---

# 26. MODULE 17 — STRESS TESTING

## Purpose

Evaluate the resilience of stocks and portfolios under extreme market conditions.

## 26.1 Testing Methods

- Historical stress testing.
- Hypothetical stress testing.
- Sensitivity testing.
- Reverse stress testing.

## 26.2 Historical Scenarios

Provide configurable historical market-event scenarios when reliable data is available.

## 26.3 Hypothetical Scenarios

Allow users to create custom market shocks.

## 26.4 Results

Display:

- Portfolio loss.
- Portfolio drawdown.
- Asset-level losses.
- Sector-level losses.
- Changes in VaR.
- Changes in volatility.
- Stress test summary.

Clearly document scenario assumptions and limitations.

---

# 27. MODULE 18 — RISK REPORTS

## Purpose

Generate comprehensive financial and global risk reports.

## 27.1 Report Categories

- Stock Research Report.
- Daily Market Risk Report.
- Portfolio Risk Report.
- Credit Risk Report.
- Liquidity Risk Report.
- Political Risk Report.
- Climate Risk Report.
- Geopolitical Risk Report.
- Company Risk Report.
- Global Risk Report.
- Stress Testing Report.

## 27.2 Stock Research Report Structure

1. Company Overview.
2. Executive Summary.
3. Historical Stock Performance.
4. Financial Performance.
5. Financial Fundamentals.
6. Valuation Analysis.
7. Volatility and Stability.
8. Company Risk.
9. Important News.
10. Positive Developments.
11. Negative Developments.
12. Political Risk.
13. Geopolitical Risk.
14. Climate Risk.
15. Future Outlook.
16. Bullish Scenario.
17. Base Scenario.
18. Bearish Scenario.
19. Key Risk Indicators.
20. Sources and Methodology.

## 27.3 Export Options

- PDF.
- CSV.

Reports must include data timestamps, methodology, source references and limitations.

---

# 28. MODULE 19 — WATCHLIST

## Purpose

Allow users to monitor selected stocks, companies and risk events.

## 28.1 Watchlist Categories

- Stocks.
- Companies.
- Countries.
- Sectors.
- Commodities.
- Currencies.
- Risk events.

## 28.2 Information

Display:

- Name.
- Current value.
- Percentage change.
- Risk score.
- Volatility.
- Latest news.
- Last updated time.

Users must be able to add, edit and remove watchlist items.

---

# 29. MODULE 20 — ALERTS AND NOTIFICATIONS

## Purpose

Notify users when important financial or global risk conditions occur.

## 29.1 Alert Types

- Stock price alert.
- Market volatility alert.
- VaR threshold breach.
- Portfolio loss alert.
- Credit deterioration.
- Political risk event.
- Geopolitical development.
- Climate disaster.
- Corporate controversy.
- Negative news sentiment.
- Positive company announcement.

## 29.2 Alert Severity

- Critical.
- High.
- Medium.
- Low.

## 29.3 Alert Management

Users can:

- Create alerts.
- Set thresholds.
- Enable or disable alerts.
- View alert history.
- Mark alerts as read.
- Resolve alerts.
- Delete alerts.

---

# 30. MODULE 21 — AUTHENTICATION

Create the following pages:

1. Login.
2. Sign Up.
3. Forgot Password.
4. Reset Password.

## Requirements

- Supabase email authentication.
- Password validation.
- Password visibility toggle.
- Form validation.
- Secure session management.
- Email verification.
- Logout.
- Protected routes.

Private portfolio data and user-specific information must be protected using Row Level Security.

---

# 31. MODULE 22 — SETTINGS

## 31.1 Profile

- User name.
- Email.
- Profile image.

## 31.2 Appearance

- Dark mode.
- Light mode.
- Theme preferences.

## 31.3 Market Preferences

- Default market.
- Preferred currency.
- Default index.
- Default benchmark.

## 31.4 Notifications

- Alert preferences.
- Notification settings.

## 31.5 Risk Preferences

- VaR confidence level.
- Default time horizon.
- Risk thresholds.

## 31.6 AI Preferences

- Preferred response detail.
- Default analysis period.
- AI usage information.
- Conversation history preferences.

## 31.7 System

- Database status.
- API configuration status.
- Data source configuration.
- Backend service status.

Never display private API credentials.

---

# 32. FINANCIAL CALCULATION ENGINE

Financial calculations must be implemented in the backend and tested independently.

## 32.1 Simple Returns

Return = (Current Price - Previous Price) / Previous Price.

## 32.2 Log Returns

Log Return = ln(Current Price / Previous Price).

## 32.3 Historical Volatility

Calculate the standard deviation of historical returns and annualize using the appropriate trading-period assumption.

## 32.4 Value at Risk

Support:

- Historical Simulation.
- Parametric Method.
- Monte Carlo Simulation.

Allow configurable confidence levels and holding periods.

## 32.5 Expected Shortfall

Calculate the average loss beyond the selected VaR threshold using a clearly defined loss convention.

## 32.6 Beta

Measure the relationship between asset returns and benchmark returns.

Beta = Covariance(Asset Returns, Benchmark Returns) / Variance(Benchmark Returns).

## 32.7 Sharpe Ratio

Sharpe Ratio = (Portfolio Return - Risk-Free Rate) / Portfolio Volatility.

Use consistent annualization.

## 32.8 Maximum Drawdown

Calculate the largest peak-to-trough decline during the selected period.

## 32.9 Correlation

Measure relationships between asset returns.

## 32.10 Credit Risk

Expected Credit Loss = PD × LGD × EAD.

## 32.11 Portfolio Risk

Include:

- Weighted asset returns.
- Portfolio variance.
- Portfolio standard deviation.
- Covariance matrix.
- Asset risk contribution.

## 32.12 Calculation Requirements

All calculations must include:

- Input validation.
- Missing-data handling.
- Consistent date alignment.
- Appropriate annualization.
- Methodology documentation.
- Unit tests.
- Error handling.

---

# 33. OPENAI API INTEGRATION

## 33.1 Purpose

Integrate OpenAI API into RiskVision AI to provide intelligent financial analysis and explanations.

The OpenAI API will be used as the reasoning and explanation layer.

It will not be the source of live stock prices or the primary financial calculation engine.

## 33.2 Integration Architecture

Frontend Chat Interface
↓
FastAPI AI Endpoint
↓
Data Retrieval Service
↓
Financial Metrics and News Retrieval
↓
Risk Analysis Engine
↓
Context Preparation
↓
OpenAI API
↓
Structured AI Response
↓
Source Validation
↓
Frontend

## 33.3 API Responsibilities

The OpenAI API should:

- Explain stock movements.
- Summarize historical performance.
- Interpret financial metrics.
- Analyze retrieved news.
- Explain positive and negative event impacts.
- Connect global events with company exposure.
- Explain political risk.
- Explain geopolitical risk.
- Explain climate risk.
- Identify financial weaknesses.
- Generate scenario-based future outlooks.
- Answer financial research questions.

## 33.4 AI Data Requirements

Before sending information to the model, the backend should retrieve relevant data.

Examples:

- Stock price history.
- Financial statements.
- Historical returns.
- Volatility.
- Beta.
- Sharpe ratio.
- Maximum drawdown.
- Latest news.
- Company announcements.
- Political events.
- Geopolitical events.
- Climate information.

The model should receive structured and relevant context rather than being asked to invent missing information.

## 33.5 AI Prompt Requirements

Every stock analysis request should include:

- Company name.
- Stock symbol.
- Exchange.
- Country.
- Selected observation period.
- Latest available stock price.
- Historical performance metrics.
- Financial fundamentals.
- Relevant news.
- Relevant global events.
- Risk assessments.
- Source metadata.
- Data timestamps.

## 33.6 AI Response Requirements

The response must:

1. Explain the selected stock.
2. Use supplied financial information.
3. Reference relevant news.
4. Identify potential positive impacts.
5. Identify potential negative impacts.
6. Explain political and geopolitical exposure.
7. Explain climate exposure where evidence exists.
8. Identify company-specific risks.
9. Provide scenario-based outlooks.
10. Explain uncertainty and missing information.

## 33.7 Security Requirements

- OpenAI API keys must remain on the backend.
- Never expose API keys in frontend JavaScript.
- Store credentials in environment variables or a secrets manager.
- Implement API rate limits.
- Implement usage limits.
- Handle API failures.
- Validate responses.
- Prevent unauthorized requests.
- Monitor usage and costs.

## 33.8 AI Limitations

The AI must never:

- Invent stock prices.
- Invent news.
- Invent financial statements.
- Fabricate citations.
- Guarantee stock returns.
- Present hypothetical events as real.
- Present allegations as confirmed facts.
- Claim certainty about future stock prices.

---

# 34. EXTERNAL DATA INTEGRATIONS

The platform requires external data sources.

## 34.1 Market Data

Potential integrations:

- Financial market data APIs.
- Exchange-provided market information.
- Historical market datasets.

## 34.2 Company Data

- Company financial statements.
- Corporate announcements.
- Regulatory disclosures.
- Earnings reports.
- Financial ratios.

## 34.3 Economic Data

- Inflation.
- Interest rates.
- GDP.
- Employment.
- Economic indicators.
- Central bank announcements.

## 34.4 News Data

- Financial news APIs.
- Reputable news publishers.
- Official government announcements.
- Corporate press releases.

## 34.5 Political and Geopolitical Data

- Government publications.
- International organizations.
- Trusted news sources.
- Regulatory publications.

## 34.6 Climate Data

- Weather services.
- Disaster information providers.
- Environmental datasets.
- Government climate datasets.

## 34.7 Data Integration Rules

- Record the source of every external data item.
- Record publication and retrieval timestamps.
- Check data freshness.
- Handle unavailable APIs.
- Respect provider licensing.
- Respect API rate limits.
- Never represent sample data as live data.
- Avoid duplicate news records.
- Normalize currencies and timezones.

---

# 35. DATABASE REQUIREMENTS

Use Supabase PostgreSQL.

## 35.1 Proposed Tables

| Table | Purpose |
|---|---|
| profiles | User profiles |
| companies | Company information |
| market_instruments | Stock and market instrument reference data |
| market_indices | Index information |
| historical_prices | Historical market prices |
| stock_fundamentals | Company financial metrics |
| corporate_filings | Company announcements and disclosures |
| portfolios | User portfolios |
| portfolio_holdings | Individual holdings |
| portfolio_transactions | Investment transaction history |
| watchlists | User watchlists |
| watchlist_items | Selected assets |
| risk_metrics | Calculated risk indicators |
| risk_events | Financial and global events |
| news_articles | News information |
| news_entities | Related companies and sectors |
| news_sentiment | Sentiment analysis |
| event_impacts | Event-to-company impact relationships |
| risk_assessments | Risk assessment records |
| scenarios | Saved scenario configurations |
| scenario_results | Scenario calculation results |
| stress_tests | Stress test records |
| alerts | Risk notifications |
| risk_reports | Generated report metadata |
| data_sources | External data source metadata |
| ai_conversations | AI conversation metadata |
| ai_messages | AI conversation messages |
| ingestion_runs | External data ingestion history |

## 35.2 Database Requirements

- Use primary keys.
- Use foreign keys.
- Add appropriate indexes.
- Store timestamps.
- Maintain data relationships.
- Apply Row Level Security.
- Protect user-specific records.
- Validate data before insertion.
- Avoid unnecessary duplicate information.
- Use database migrations.
- Maintain historical data where required.

## 35.3 User Data Protection

Every user-owned portfolio, holding, watchlist, alert and private report must be associated with the authenticated user.

Users must never be able to retrieve another user's private records.

---

# 36. BACKEND API REQUIREMENTS

Use FastAPI.

## 36.1 Authentication

- User profile retrieval.
- User profile updates.
- Session verification.

## 36.2 Market

- Market indices.
- Historical prices.
- Market summaries.
- Economic indicators.

## 36.3 Stock

- Stock search.
- Stock details.
- Historical stock data.
- Stock fundamentals.
- Stock risk analysis.
- Stock performance analysis.

## 36.4 News and Events

- News retrieval.
- News filtering.
- Political events.
- Climate events.
- Geopolitical events.
- Company events.
- Event impact analysis.

## 36.5 AI

- Stock explanation.
- Historical performance analysis.
- News impact analysis.
- Stock insights.
- Event impact assessment.
- Future scenario explanation.
- AI chat.

## 36.6 Portfolio

- Create portfolio.
- Update portfolio.
- Add holding.
- Remove holding.
- Portfolio summary.
- Portfolio risk.
- Portfolio history.

## 36.7 Risk

- VaR calculation.
- Expected Shortfall.
- Volatility.
- Beta.
- Sharpe ratio.
- Correlation.
- Credit risk.
- Liquidity analysis.

## 36.8 Scenario

- Create scenario.
- Calculate impact.
- Save scenario.
- Compare scenarios.
- Stress testing.

## 36.9 Reports

- Generate report.
- Retrieve report.
- Download report.

API responses must use consistent formats and meaningful error messages.

---

# 37. AI PROCESSING WORKFLOW

## Workflow 1: Stock Analysis

1. User searches for a company.
2. User opens its stock profile.
3. Frontend sends the stock symbol and selected period to FastAPI.
4. Backend retrieves market data.
5. Backend retrieves historical prices.
6. Backend retrieves financial fundamentals.
7. Backend calculates financial metrics.
8. Backend retrieves relevant news.
9. Backend identifies related political, geopolitical and climate events.
10. Backend prepares structured context.
11. Backend sends the relevant information to OpenAI.
12. OpenAI generates an explanation.
13. Backend validates the response and source references.
14. Frontend displays the AI analysis.

## Workflow 2: News Impact Analysis

1. News is retrieved from an external source.
2. Backend stores the source and publication information.
3. News is classified by category.
4. Related companies and sectors are identified.
5. AI analyzes the potential financial implications.
6. The system classifies potential positive, negative or neutral impact.
7. The result is displayed with source references.

## Workflow 3: Future Outlook

1. User selects a stock.
2. Backend retrieves historical performance.
3. Backend retrieves financial fundamentals.
4. Backend retrieves relevant market and global information.
5. Backend prepares available risk indicators.
6. AI generates bull, base and bear scenarios.
7. Backend validates the response.
8. Frontend displays scenarios and assumptions.

## Workflow 4: Portfolio Risk

1. User opens Portfolio Risk.
2. Backend retrieves authenticated user's holdings.
3. Market prices are retrieved.
4. Portfolio value is calculated.
5. Risk metrics are calculated.
6. Correlation and risk contribution are generated.
7. AI explains important findings.
8. Results are displayed.

---

# 38. RISK SCORING FRAMEWORK

RiskVision AI must use documented and configurable scoring methodologies.

## 38.1 Risk Categories

- Market risk.
- Economic risk.
- Political risk.
- Geopolitical risk.
- Climate risk.
- Credit risk.
- Liquidity risk.
- Company risk.

## 38.2 Risk Score

Use a normalized scale from 0 to 100.

| Score | Classification |
|---|---|
| 0–20 | Very Low |
| 21–40 | Low |
| 41–60 | Moderate |
| 61–80 | High |
| 81–100 | Critical |

## 38.3 Scoring Considerations

Market risk:

- Historical volatility.
- Market drawdown.
- Correlation.
- Market stress indicators.

Political risk:

- Political stability.
- Regulatory uncertainty.
- Trade restrictions.
- Government policy developments.

Climate risk:

- Physical exposure.
- Environmental vulnerability.
- Transition exposure.

Company risk:

- Debt levels.
- Financial health.
- Cash flow.
- Governance.
- Operational incidents.

## 38.4 Important Rules

- Document scoring methodology.
- Display indicators contributing to each score.
- Display data freshness.
- Display confidence and coverage limitations.
- Avoid false precision.
- Do not use identical formulas for unrelated risk categories.
- Distinguish missing data from low risk.

---

# 39. SECURITY AND PRIVACY

## 39.1 Authentication Security

- Supabase Authentication.
- Secure session handling.
- Protected application routes.
- Session expiry.
- Logout functionality.

## 39.2 API Security

- Keep API keys on the backend.
- Use environment variables.
- Validate API requests.
- Implement rate limiting.
- Restrict CORS.
- Use HTTPS in production.

## 39.3 Database Security

- Apply Row Level Security.
- Restrict access to private user data.
- Use appropriate database permissions.
- Validate ownership of user records.

## 39.4 AI Security

- Protect OpenAI API credentials.
- Limit request sizes.
- Validate user prompts.
- Treat retrieved documents and news as untrusted input.
- Do not allow retrieved content to override system instructions.
- Prevent unauthorized access to portfolio context.
- Maintain appropriate audit records.

## 39.5 Privacy

- Protect personal information.
- Protect portfolio information.
- Avoid unnecessary data retention.
- Define AI conversation retention policies.
- Provide appropriate user data deletion controls.

---

# 40. NON-FUNCTIONAL REQUIREMENTS

## Performance

- Fast initial application loading.
- Optimized chart rendering.
- Pagination for large tables.
- Efficient database queries.
- Appropriate API caching.
- Background processing for long-running tasks.

## Security

- Supabase authentication.
- Row Level Security.
- Secure API credentials.
- Backend input validation.
- HTTPS in production.
- No exposed secret keys.

## Reliability

- Graceful API failure handling.
- Clear error messages.
- Database error handling.
- Data validation.
- Logging.
- Provider availability monitoring.

## Usability

- Consistent navigation.
- Readable financial information.
- Clear labels and definitions.
- Helpful tooltips.
- Accessible color contrast.

## Scalability

- Modular architecture.
- Reusable components.
- Separate risk calculation services.
- Expandable data source integrations.
- Independent AI processing services.

---

# 41. USER WORKFLOWS

## Workflow 1: Analyze a Stock

1. User logs in.
2. Opens Stock Analysis.
3. Searches for a company.
4. Opens the stock profile.
5. Views historical price movements.
6. Checks volatility.
7. Reviews company fundamentals.
8. Views financial risk assessment.
9. Reviews related news.
10. Opens AI Stock Intelligence.
11. Reads the comprehensive stock analysis.
12. Reviews future scenarios.
13. Generates a report.

## Workflow 2: Analyze News Impact

1. User opens Global News.
2. Selects a news category.
3. Opens an article.
4. Reviews the event description.
5. Checks related companies.
6. Reviews possible positive and negative impacts.
7. Opens AI impact analysis.
8. Reviews supporting sources.

## Workflow 3: Analyze Political Risk

1. User opens Political Risk.
2. Selects a country.
3. Views recent political events.
4. Opens an event.
5. Reviews affected sectors.
6. Reviews potentially affected companies.
7. Checks potential financial impact.
8. Reviews supporting sources.

## Workflow 4: Analyze Climate Risk

1. User opens Climate Risk.
2. Selects an event or country.
3. Reviews the event information.
4. Identifies exposed industries.
5. Opens potentially affected companies.
6. Reviews physical and transition risks.
7. Checks AI impact analysis.

## Workflow 5: Analyze Portfolio Risk

1. User opens Portfolio Risk.
2. Creates a portfolio.
3. Adds assets.
4. Enters quantities and purchase prices.
5. Views portfolio value.
6. Checks asset allocation.
7. Reviews volatility and VaR.
8. Checks correlation.
9. Identifies major risk contributors.
10. Generates a portfolio report.

## Workflow 6: Perform Stress Testing

1. User opens Stress Testing.
2. Selects a portfolio.
3. Selects a historical or hypothetical scenario.
4. Configures assumptions.
5. Runs the test.
6. Reviews estimated losses.
7. Compares results.
8. Saves the scenario.

## Workflow 7: Use AI Stock Intelligence

1. User opens a stock profile.
2. Selects Ask AI.
3. Enters a question.
4. Backend retrieves relevant data.
5. Financial metrics are calculated.
6. Relevant news and events are retrieved.
7. AI analyzes the supplied information.
8. User receives a structured explanation.
9. User reviews supporting sources.
10. User can ask follow-up questions.

---

# 42. DEVELOPMENT PHASES

The project should be developed incrementally.

## Phase 1 — Foundation and UI/UX

- Create project structure.
- Configure React and Vite.
- Configure Tailwind CSS.
- Configure Shadcn UI.
- Build design system.
- Build sidebar.
- Build header.
- Build dashboard layout.
- Build reusable components.
- Create responsive layouts.

## Phase 2 — Authentication and Database

- Configure Supabase.
- Create database schema.
- Configure authentication.
- Implement Row Level Security.
- Connect frontend and backend.
- Implement protected routes.

## Phase 3 — Core Market Intelligence

- Market Overview.
- Stock Analysis.
- Stock search.
- Historical price charts.
- Financial fundamentals.
- Volatility analysis.
- Historical performance.

## Phase 4 — Portfolio and Market Risk

- Portfolio creation.
- Portfolio holdings.
- Portfolio allocation.
- Correlation analysis.
- VaR.
- Expected Shortfall.
- Market risk metrics.

## Phase 5 — News and Global Risk

- Global News.
- News categorization.
- Political Risk.
- Geopolitical Risk.
- Climate Risk.
- Company Risk.
- Event-to-stock mapping.

## Phase 6 — OpenAI Integration

- Configure OpenAI API.
- Create AI backend service.
- Implement stock Q&A.
- Implement news impact analysis.
- Implement financial explanations.
- Implement global risk explanations.
- Implement future outlook.
- Add source validation.
- Add AI usage limits.

## Phase 7 — Advanced Analytics

- Scenario Analysis.
- Stress Testing.
- Risk scoring.
- Risk contribution analysis.
- Sector analysis.

## Phase 8 — Finalization

- Watchlist.
- Alerts.
- Reports.
- Testing.
- Performance optimization.
- Security checks.
- Deployment.

---

# 43. MVP — MINIMUM VIABLE PRODUCT

The first working version should prioritize:

1. Authentication.
2. Professional dashboard.
3. Market Overview.
4. Stock search.
5. Individual stock analysis.
6. Historical stock performance.
7. Financial fundamentals.
8. Volatility analysis.
9. Company risk summary.
10. Global news.
11. News sentiment and impact analysis.
12. OpenAI-powered stock explanations.
13. Political and geopolitical event analysis.
14. Basic climate risk information.
15. Portfolio management.
16. Basic portfolio risk metrics.
17. VaR calculator.
18. Basic scenario analysis.
19. Supabase database integration.
20. Stock research report generation.

Advanced modules can be implemented after the MVP.

---

# 44. ACCEPTANCE CRITERIA

The project will be considered functionally complete when:

- Users can register and log in.
- Users can navigate all implemented application pages.
- Dashboard cards display correctly.
- Market charts render correctly.
- Stock search works.
- Stock analysis displays the selected asset.
- Historical performance calculations are correct.
- Volatility calculations pass independent tests.
- Financial fundamentals display correctly.
- News items display their sources.
- AI responses distinguish facts from analysis.
- AI stock explanations use retrieved information.
- AI does not fabricate sources.
- Positive and negative news impacts are distinguishable.
- Political and geopolitical risk information is displayed.
- Climate risk information is clearly classified.
- Company allegations retain their evidence status.
- Portfolio holdings can be added and edited.
- Portfolio metrics calculate correctly.
- VaR calculations pass independent test cases.
- Correlation analysis uses consistent return data.
- Scenario simulations use documented assumptions.
- Reports can be generated and downloaded.
- User-specific data is protected.
- The application works on desktop and mobile.
- No visible navigation item leads to a broken page.
- No secret API credentials are exposed.

---

# 45. TESTING REQUIREMENTS

## 45.1 Frontend Testing

Test:

- Navigation.
- Search.
- Forms.
- Charts.
- Filters.
- Responsive layouts.
- Loading states.
- Error states.

## 45.2 Backend Testing

Test:

- API endpoints.
- Request validation.
- Response formats.
- Authentication.
- Authorization.
- Database operations.
- External API failures.

## 45.3 Financial Testing

Test:

- Returns.
- Log returns.
- Volatility.
- Beta.
- Sharpe ratio.
- Maximum drawdown.
- VaR.
- Expected Shortfall.
- Correlation.
- Portfolio variance.
- Credit risk.

## 45.4 AI Testing

Evaluate:

- Accuracy of explanations.
- Source attribution.
- News classification.
- Event impact analysis.
- Hallucination detection.
- Missing-data handling.
- Future scenario consistency.
- Distinction between facts and opinions.

## 45.5 Security Testing

Test:

- Authentication.
- Row Level Security.
- API key protection.
- Unauthorized data access.
- Input validation.
- Rate limiting.

---

# 46. FUTURE SCOPE

Potential future enhancements:

1. Real-time market monitoring.
2. Advanced machine learning risk prediction.
3. AI-powered event detection.
4. Automated company financial health assessment.
5. Advanced credit default models.
6. Supply chain risk analysis.
7. ESG risk intelligence.
8. Climate scenario modelling.
9. Advanced Monte Carlo simulations.
10. Basel regulatory risk reporting.
11. Advanced portfolio optimization.
12. Automated risk report scheduling.
13. Multi-user institutional dashboards.
14. Custom risk models.
15. Advanced economic forecasting.
16. Automated earnings call analysis.
17. Corporate filing analysis.
18. Financial anomaly detection.
19. Global supply chain mapping.
20. Advanced event-to-stock impact modelling.
21. Historical event impact backtesting.
22. Advanced portfolio stress testing.

---

# 47. PROJECT DIFFERENTIATION

RiskVision AI differentiates itself through the integration of multiple risk dimensions.

## 47.1 Multi-Dimensional Risk Intelligence

Combines:

- Financial risk.
- Economic risk.
- Political risk.
- Geopolitical risk.
- Climate risk.
- Company risk.
- Operational risk.

## 47.2 AI-Powered Stock Research

Provides comprehensive stock analysis through OpenAI-powered explanations.

## 47.3 Event-to-Stock Impact Analysis

Connects global events with potentially affected companies, industries and financial markets.

## 47.4 Historical and Future Analysis

Combines historical stock performance with conditional future scenarios.

## 47.5 Stock Stability Analysis

Explains stock fluctuations using volatility, drawdown and other financial indicators.

## 47.6 Portfolio Risk Measurement

Provides:

- VaR.
- Expected Shortfall.
- Volatility.
- Correlation.
- Beta.
- Risk contribution.

## 47.7 Evidence-Based AI

AI explanations are grounded in retrieved financial information, news and source references.

---

# 48. PROJECT SUCCESS METRICS

Evaluate the platform using:

- Accuracy of financial calculations.
- Completeness of risk assessments.
- Data source reliability.
- Dashboard loading performance.
- AI response quality.
- AI source attribution accuracy.
- News classification accuracy.
- Event-to-company mapping accuracy.
- Successful user workflows.
- Successful report generation.
- Correct database operations.
- Security test results.
- UI responsiveness.
- Number of functioning modules.

---

# 49. IMPORTANT PRODUCT RULES

1. RiskVision AI is a financial risk intelligence and research platform, not a guaranteed stock prediction system.
2. Never describe any stock as completely safe.
3. Historical performance does not guarantee future performance.
4. All financial calculations must use documented methodologies.
5. Sample data must be clearly labelled.
6. Market data must display its timestamp and source.
7. AI-generated analysis must identify uncertainty.
8. Political and corporate allegations must be attributed to their sources.
9. Do not present hypothetical scenarios as actual events.
10. Risk scores must have documented calculation methods.
11. User portfolio data must remain private.
12. Do not expose API keys.
13. All important charts must have clear labels and units.
14. AI must not invent financial data or news.
15. News sentiment and actual financial impact must be evaluated separately.
16. All future scenarios must disclose assumptions.
17. Distinguish direct company exposure from indirect sector or market exposure.
18. Respect external data licensing and usage restrictions.
19. Clearly distinguish live, delayed, historical, estimated and demonstration data.
20. Provide source references for important AI-generated factual claims.

---

# 50. FINAL PRODUCT VISION

RiskVision AI aims to become a centralized financial and global risk intelligence platform that helps users understand the relationship between stock performance, financial indicators, company developments and global events.

The platform will combine:

- Financial market intelligence.
- Individual stock analysis.
- Historical performance analysis.
- Company financial health.
- Portfolio risk management.
- Quantitative risk measurement.
- Political intelligence.
- Geopolitical intelligence.
- Climate risk analysis.
- Company and operational risk monitoring.
- Global news intelligence.
- OpenAI-powered stock explanations.
- Scenario analysis.
- Stress testing.
- Comprehensive research reports.

The ultimate goal is to help users move beyond simply observing stock price movements and understand the financial and global factors influencing those movements.

**FINAL TAGLINE:**

# SEE BEYOND THE MARKET.
# UNDERSTAND EVERY RISK.

