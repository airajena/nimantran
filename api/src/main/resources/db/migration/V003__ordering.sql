create table customer_order (
    id                 bigint generated always as identity primary key,
    public_id          uuid        not null unique,
    reference          text        not null unique,
    idempotency_key    uuid        not null unique,
    request_hash       text        not null,
    status             text        not null check (status in ('AWAITING_PAYMENT', 'PAID', 'BRIEF_RECEIVED', 'IN_DESIGN', 'DRAFT_READY', 'CHANGES_REQUESTED', 'APPROVED', 'DELIVERED', 'EXPIRED', 'CANCELLED')),
    product_slug       text        not null,
    product_name       text        not null,
    design_slug        text        not null,
    design_name        text        not null,
    colour             text,
    price_paise        bigint      not null check (price_paise > 0),
    currency           char(3)     not null,
    draft_working_days int         not null check (draft_working_days > 0),
    change_rounds      int         not null check (change_rounds >= 0),
    rounds_used        int         not null default 0,
    customer_name      text        not null,
    email              text        not null,
    whatsapp           text        not null,
    event_date         date        not null,
    placed_at          timestamptz not null,
    draft_due          date,
    approved_at        timestamptz,
    details_erased_at  timestamptz,
    version            int         not null,
    check (rounds_used between 0 and change_rounds)
);
create index customer_order_email on customer_order (lower(email));
create index customer_order_queue on customer_order (status, draft_due, id);

-- What the customer agreed to buy never changes, whatever happens to the catalogue later.
create function keep_what_was_bought() returns trigger language plpgsql as $$
begin
    if (new.public_id, new.reference, new.product_slug, new.product_name, new.design_slug, new.design_name, new.colour, new.price_paise, new.currency, new.draft_working_days, new.change_rounds, new.placed_at)
        is distinct from
       (old.public_id, old.reference, old.product_slug, old.product_name, old.design_slug, old.design_name, old.colour, old.price_paise, old.currency, old.draft_working_days, old.change_rounds, old.placed_at)
    then raise exception 'What was bought cannot be changed';
    end if;
    return new;
end $$;
create trigger customer_order_bought before update on customer_order for each row execute function keep_what_was_bought();

create table order_status_change (
    id          bigint generated always as identity primary key,
    order_id    bigint      not null references customer_order (id),
    from_status text        not null,
    to_status   text        not null,
    actor       text        not null,
    at          timestamptz not null
);
create table consent_record (
    id              bigint generated always as identity primary key,
    order_id        bigint      not null references customer_order (id),
    notice_version  text        not null,
    at              timestamptz not null
);
revoke update, delete on order_status_change, consent_record from ${app_user};
