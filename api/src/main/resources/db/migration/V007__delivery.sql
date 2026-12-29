create table draft (
    id              bigint generated always as identity primary key,
    order_public_id uuid        not null,
    number          int         not null check (number > 0),
    link            text        not null,
    note            text        not null,
    sent_at         timestamptz not null,
    unique (order_public_id, number)
);
create table change_round (
    id       bigint generated always as identity primary key,
    draft_id bigint      not null unique references draft (id),
    changes  jsonb       not null,
    sent_at  timestamptz not null
);
create table approval (
    id             bigint generated always as identity primary key,
    draft_id       bigint      not null unique references draft (id),
    names_checked  boolean     not null check (names_checked),
    dates_checked  boolean     not null check (dates_checked),
    venues_checked boolean     not null check (venues_checked),
    approved_at    timestamptz not null
);
-- The list of changes a customer is still writing.
create table open_changes (
    order_public_id uuid        not null primary key,
    changes         jsonb       not null,
    saved_at        timestamptz not null
);
create table final_link (
    id              bigint generated always as identity primary key,
    order_public_id uuid not null,
    position        int  not null,
    label           text not null,
    url             text not null,
    unique (order_public_id, position)
);
