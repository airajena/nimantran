create table payment_request (
    id                bigint generated always as identity primary key,
    order_public_id   uuid        not null unique,
    amount_paise      bigint      not null check (amount_paise > 0),
    currency          char(3)     not null,
    status            text        not null check (status in ('PENDING', 'PAID')),
    razorpay_order_id text unique,
    created_at        timestamptz not null,
    last_checked_at   timestamptz,
    version           int         not null
);
create table payment (
    id                  bigint generated always as identity primary key,
    payment_request_id  bigint      not null unique references payment_request (id),
    razorpay_payment_id text        not null unique,
    amount_paise        bigint      not null check (amount_paise > 0),
    currency            char(3)     not null,
    method              text,
    captured_at         timestamptz not null
);
create table refund (
    id                 bigint generated always as identity primary key,
    public_id          uuid        not null unique,
    payment_id         bigint      not null references payment (id),
    idempotency_key    uuid        not null unique,
    razorpay_refund_id text unique,
    amount_paise       bigint      not null check (amount_paise > 0),
    reason             text        not null check (length(trim(reason)) > 0),
    status             text        not null check (status in ('ASKED', 'PENDING', 'PROCESSED', 'FAILED')),
    requested_by       text        not null,
    requested_at       timestamptz not null,
    version            int         not null
);
create index refund_payment on refund (payment_id);
-- Exactly what Razorpay sent. The body can hold an email and a phone number, so it goes after 90 days.
create table payment_event (
    id                bigint generated always as identity primary key,
    razorpay_event_id text        not null unique,
    type              text        not null,
    raw_body          text,
    received_at       timestamptz not null,
    outcome           text
);
-- Payments a person has to look at. Nothing here has been applied to an order.
create table payment_review (
    id                  bigint generated always as identity primary key,
    public_id           uuid        not null unique,
    problem             text        not null,
    razorpay_payment_id text        not null,
    razorpay_order_id   text,
    amount_paise        bigint      not null,
    currency            text        not null,
    noticed_at          timestamptz not null,
    resolution          text,
    resolved_by         text,
    resolved_at         timestamptz,
    unique (problem, razorpay_payment_id)
);
