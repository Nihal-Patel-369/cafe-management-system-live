-- Add generate_bill_on_order setting to cafes table
ALTER TABLE cafes ADD COLUMN IF NOT EXISTS generate_bill_on_order boolean DEFAULT true;

COMMENT ON COLUMN cafes.generate_bill_on_order IS 'Whether to automatically generate bill on customer phone when order is placed';