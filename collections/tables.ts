import supabase from "../config/db.config.ts";
import { AppError } from "../types/express-error.ts";
import { emitter } from "../utils/emiter.ts";



/**
 * 
 * Before Running this funtion run this Sql Code in the Sql Edditor
 * 
 * 
 Sql Cmds
create or replace function exec_sql(sql text)
returns void
language plpgsql
security definer
as $$
begin
  execute sql;
end;
$$;

 */

// TODO :: USER LOGGERS

async function createTables() {
  const { error } = await supabase.rpc("exec_sql", {
    sql: `
      -- ============================================
      -- Enums + Extensions
      -- ============================================
      do $$
      begin
        if not exists (select 1 from pg_type where typname = 'user_role') then
          create type user_role as enum ('user', 'admin');
        end if;
      end $$;

      create extension if not exists "pgcrypto";

      -- ============================================
      -- Base Tables
      -- ============================================

      create table if not exists api_log (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        endpoint text,
        method text,
        status_code int,
        response_time numeric,
        ip_address text,
        upload_at timestamp
      );

      create table if not exists app_errors (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        error_message text,
        stack_trace text,
        method_name text,
        level text
      );

      -- Users
      create table if not exists users (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        name text not null,
        email text unique not null,
        password_hash text not null,
        type user_role not null default 'user',
        phone_number text,
        address text
      );

      -- Products
      create table if not exists products (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        user_id uuid references users(id) on delete cascade,
        name text not null,
        description text,
        price numeric(10,2) not null,
        stock int default 0,
        product_type text,
        image_urls text[] default '{}'
      );

      -- Wishlist
      create table if not exists wishlist (
        id uuid primary key default gen_random_uuid(),
        user_id uuid references users(id) on delete cascade,
        product_ids uuid[] default '{}',
        created_at timestamp default now()
      );

      -- Carts
      create table if not exists carts (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        user_id uuid unique references users(id) on delete cascade,
        product_ids uuid[] default '{}',
        product_count int default 0
      );

      -- Payment Methods
      create table if not exists payment_methods (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        user_id uuid references users(id) on delete cascade,
        card_number text,
        expiry_date text,
        cardholder_name text,
        brand text
      );

      -- Orders
      create table if not exists orders (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        user_id uuid references users(id) on delete cascade,
        status text default 'pending',
        total_amount numeric(10,2),
        product_ids uuid[] default '{}',
        product_count int default 0,
        payment_method_id uuid references payment_methods(id)
      );

      -- Order Payment History
      create table if not exists order_payment_history (
        id uuid primary key default gen_random_uuid(),
        order_id uuid references orders(id) on delete cascade,
        created_at timestamp default now(),
        amount numeric(10,2),
        method_used text,
        status text
      );

      -- Discount Coupons
      create table if not exists discount_coupons (
        id uuid primary key default gen_random_uuid(),
        created_at timestamp default now(),
        created_by uuid references users(id) on delete set null,
        coupon_code text unique not null,
        discount_percent numeric(5,2),
        valid_from date,
        valid_to date,
        product_id uuid references products(id) on delete cascade,
        product_type text,
        is_active boolean default true
      );

      -- Shipping Details
      create table if not exists shipping_details (
        id uuid primary key default gen_random_uuid(),
        order_id uuid references orders(id) on delete cascade,
        created_at timestamp default now(),
        status text,
        location text,
        expected_delivery date,
        tracking_number text
      );

      -- ============================================
      -- RLS REMOVED COMPLETELY
      -- ============================================
      -- No RLS enabled for any table
    `,
  });

  if (error) {
    console.error("❌ Error creating tables:", error);
  } else {
    emitter.emit("log", {
      msg: "✅ Tables created successfully (NO RLS ENABLED)",
      level: "info",
    });
  }
}





export { createTables };
