create table shortlist (
    id               bigint generated always as identity primary key,
    view_token_hash  text        not null unique,
    owner_token_hash text        not null unique,
    name_one         text        not null,
    name_two         text        not null,
    expires_at       timestamptz not null
);
create table shortlist_item (
    shortlist_id bigint not null references shortlist (id) on delete cascade,
    position     int    not null check (position between 1 and 4),
    design_slug  text   not null,
    primary key (shortlist_id, position),
    unique (shortlist_id, design_slug)
);
create table shortlist_choice (
    shortlist_id bigint      not null references shortlist (id) on delete cascade,
    browser_hash text        not null,
    design_slug  text        not null,
    first_name   text        not null,
    chosen_at    timestamptz not null,
    primary key (shortlist_id, browser_hash)
);
create table enquiry (
    id          bigint generated always as identity primary key,
    public_id   uuid        not null unique,
    kind        text        not null check (kind in ('CONTACT', 'CUSTOM')),
    name        text        not null,
    email       text,
    whatsapp    text,
    event_date  date,
    message     text        not null,
    received_at timestamptz not null,
    answered_by text,
    answered_at timestamptz,
    check (email is not null or whatsapp is not null)
);
create index enquiry_open on enquiry (id) where answered_at is null;
