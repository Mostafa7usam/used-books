-- Smoke test for search, normalization and row-level security.
-- Run: see "Testing the database" in README.md
\pset pager off
select norm_text('الأيــامُ'), norm_text('Hárry  Potter!'), norm_text('مكتبة ٢٠٢٤'), norm_text('رواية الحب في زمن الكوليرا');
insert into auth.users (id, email, raw_user_meta_data) values
 ('00000000-0000-0000-0000-000000000001','sara@x.com','{"full_name":"Sara Ahmed"}'),
 ('00000000-0000-0000-0000-000000000002','omar@x.com','{}'),
 ('00000000-0000-0000-0000-000000000003','admin@x.com','{}');
update profiles set role='admin' where id='00000000-0000-0000-0000-000000000003';
select id, display_name, role from profiles;

-- act as Sara
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
select slug, name, status from my_store();
select slug from my_store();
insert into books (title, author, created_by) values
 ('Harry Potter and the Philosopher''s Stone','J. K. Rowling', auth.uid()),
 ('الأيام','طه حسين', auth.uid()),
 ('عزازيل','يوسف زيدان', auth.uid()),
 ('The Alchemist','Paulo Coelho', auth.uid());
insert into listings (store_id, book_id, price_egp, condition, city)
 select (select id from stores where owner_id=auth.uid()), id, 100 + row_number() over () * 10, 'good', 'cairo' from books;
select title, score from match_books('harry poter');
select title, score from match_books('الايام');
select title, score from match_books('عزازل');
select title, score from match_books('alchemst');
select title, score from match_books('طه حسن');
select title, price_egp, store_slug, score from search_listings('هاري');
select count(*) from search_listings(null);
select title, price_egp from search_listings(null, p_sort => 'cheapest', p_max_price => 125);
-- try to escalate
do $$ begin update profiles set role='admin' where id=auth.uid(); raise notice 'BAD: escalated'; exception when others then raise notice 'ok blocked: %', sqlerrm; end $$;
do $$ begin update stores set owner_id='00000000-0000-0000-0000-000000000002' where owner_id=auth.uid(); raise notice 'BAD'; exception when others then raise notice 'ok blocked: %', sqlerrm; end $$;

-- act as Omar (buyer)
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select count(*) as omar_sees_profiles from profiles;
update listings set price_egp = 1; -- should update 0 rows
select count(*) as cheap from listings where price_egp=1;
insert into book_requests (listing_id, buyer_id, message) select id, auth.uid(), 'I want it' from listings limit 1;
do $$ begin update book_requests set status='completed'; raise notice 'BAD buyer completed'; exception when others then raise notice 'ok blocked: %', sqlerrm; end $$;
select * from request_contact((select id from book_requests limit 1));

-- Sara accepts and completes
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',false);
update book_requests set status='accepted';
update book_requests set status='completed';
-- Omar sees contact and rates
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
select * from request_contact((select id from book_requests limit 1));
insert into ratings (store_id, request_id, rater_id, stars) select l.store_id, r.id, auth.uid(), 5 from book_requests r join listings l on l.id=r.listing_id;
select * from store_stats;
do $$ begin insert into ratings (store_id, request_id, rater_id, stars) select l.store_id, r.id, auth.uid(), 1 from book_requests r join listings l on l.id=r.listing_id; raise notice 'BAD double'; exception when others then raise notice 'ok blocked: %', sqlerrm; end $$;
-- anon
reset role; set role anon; select set_config('request.jwt.claim.sub','',false);
select count(*) anon_listings from listings; select count(*) anon_profiles from profiles;

-- Facebook stores: no price needed, one store per seller, only the Messenger link is public
reset role;
create temp table fb as
 select * from add_facebook_listing('Test Seller','100000000000001','https://www.facebook.com/groups/1/user/100000000000001/','Minerals','Andrew Clark','en');
insert into fb select * from add_facebook_listing('Test Seller','100000000000001',null,'minerals','ANDREW CLARK','en');
do $$ begin
  if (select count(distinct store_slug) from fb) = 1 and (select count(distinct book_id) from listings where id in (select listing_id from fb)) = 1
  then raise notice 'ok reused store and book'; else raise notice 'BAD duplicate store or book'; end if;
  if (select count(*) from search_listings('minerls') where price_egp is null) = 2
  then raise notice 'ok unpriced listings searchable'; else raise notice 'BAD unpriced listings missing'; end if;
end $$;
set role anon;
do $$ begin if exists (select messenger_url from store_contacts where messenger_url = 'https://m.me/100000000000001') then raise notice 'ok anon sees messenger link'; else raise notice 'BAD: anon sees no messenger link'; end if; end $$;
do $$ begin perform source_url from store_contacts; raise notice 'BAD: anon reads source url'; exception when insufficient_privilege then raise notice 'ok blocked: %', sqlerrm; end $$;
do $$ begin perform add_facebook_listing('X Y','100000000000002',null,'T','A','en'); raise notice 'BAD: anon adds stores'; exception when insufficient_privilege then raise notice 'ok blocked: %', sqlerrm; end $$;
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false);
do $$ begin perform facebook_user_id from store_contacts; raise notice 'BAD: buyer reads facebook id column'; exception when insufficient_privilege then raise notice 'ok blocked: %', sqlerrm; end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false);
do $$ begin delete from store_contacts; raise notice 'BAD: admin deletes contacts over the API'; exception when insufficient_privilege then raise notice 'ok blocked: %', sqlerrm; end $$;
reset role;
