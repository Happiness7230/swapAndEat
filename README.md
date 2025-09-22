# TechOffHack Swap Market

## Setup

1. Copy `.env.example` to `.env` and fill values.
2. Create MySQL database `techoffhack_swap_market`.
3. Run the schema:

```bash
mysql -u root -p techoffhack_swap_market < scripts/schema.sql
```

4. Install and run:

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.
