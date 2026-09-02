-- Migration to add type and barcode columns to products table

alter table products add column if not exists type text default 'physical'; -- 'physical' or 'digital'
alter table products add column if not exists barcode text;
