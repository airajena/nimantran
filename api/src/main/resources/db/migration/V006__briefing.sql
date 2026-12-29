create table brief (
    id              bigint generated always as identity primary key,
    order_public_id uuid        not null unique,
    content         jsonb       not null,
    saved_at        timestamptz not null,
    submitted_at    timestamptz,
    version         int         not null
);
create table photo (
    id              bigint generated always as identity primary key,
    public_id       uuid        not null unique,
    order_public_id uuid        not null,
    storage_key     text        not null unique,
    name            text        not null,
    bytes           bigint      not null check (bytes > 0),
    width           int         not null,
    height          int         not null,
    added_at        timestamptz not null
);
create index photo_order on photo (order_public_id, id);
