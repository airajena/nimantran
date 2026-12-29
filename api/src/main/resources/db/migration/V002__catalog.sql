create table product (
    slug               text   not null primary key,
    name               text   not null,
    price_paise        bigint not null check (price_paise > 0),
    currency           char(3) not null default 'INR',
    draft_working_days int    not null check (draft_working_days > 0),
    change_rounds      int    not null check (change_rounds >= 0),
    active             boolean not null default true,
    position           int    not null
);
create table design (
    slug     text    not null primary key,
    name     text    not null,
    sample   boolean not null default true,
    active   boolean not null default true,
    position int     not null
);
create table design_colour (
    design_slug text not null references design (slug),
    slug        text not null,
    position    int  not null,
    primary key (design_slug, slug)
);
revoke insert, update, delete on product, design, design_colour from ${app_user};
