-- Migration to add price_on_request column to products table

alter table products add column if not exists price_on_request boolean default false;
