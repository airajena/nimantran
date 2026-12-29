create table access_link (
    id              bigint generated always as identity primary key,
    order_public_id uuid        not null,
    token_hash      text        not null unique,
    created_at      timestamptz not null,
    expires_at      timestamptz not null,
    used_at         timestamptz
);
create table staff_member (
    id              bigint generated always as identity primary key,
    public_id       uuid        not null unique,
    email           text        not null,
    password_hash   text        not null,
    totp_secret     text        not null,
    last_code_step  bigint      not null default 0,
    role            text        not null check (role in ('OWNER', 'DESIGNER')),
    failed_attempts int         not null default 0,
    locked_until    timestamptz,
    created_at      timestamptz not null,
    disabled_at     timestamptz
);
create unique index staff_member_email on staff_member (lower(email));
