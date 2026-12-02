# D1 seed: menu data from d1/menu_source.py (the brand website is the source). Writes seed.sql.
import runpy, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
g = runpy.run_path(os.path.join(HERE, 'menu_source.py'), run_name='seedsrc')
MERCH, BRANCH = g['MERCH'], g['BRANCH']
gid, CATS, PRODUCTS, TOPPINGS, SUGAR, ICE, LARGE_DELTA = g['gid'], g['CATS'], g['PRODUCTS'], g['TOPPINGS'], g['SUGAR'], g['ICE'], g['LARGE_DELTA']
def q(s): return "'" + str(s).replace("'", "''") + "'"
def j(d): return q(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
out = []; w = out.append
w('-- D1 seed: An cha menu from the public website. Run after schema.sql.')
w(f"insert into merchants (id, slug, name, status, commission_bps) values ('{MERCH}', 'ancha', 'An cha 安茶', 'active', 0);")
hours = {d: [['08:00', '22:00']] for d in ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']}
w(f"insert into branches (id, merchant_id, name, address, phone, open_hours, is_open, accepts_pickup) values ('{BRANCH}', '{MERCH}', 'An cha Toul Tompoung', {q('Land No.229, St.155, Sangkat Toul Tompoung 1, Khan Chamkarmorn, Phnom Penh, Cambodia')}, '+85561619088', {j(hours)}, 1, 1);")
w(f"insert into staff (id, email, merchant_id, branch_id, role, display_name) values ('{gid('staff','owner')}', 'leanhdnvn84@gmail.com', '{MERCH}', null, 'owner', 'Owner');")
cat_id = {}
for i, c in enumerate(CATS):
    cid = gid('cat', c); cat_id[c] = cid
    w(f"insert into categories (id, merchant_id, name, sort) values ('{cid}', '{MERCH}', {j({'en': c})}, {i+1});")
size_g, sugar_g, ice_g, top_g = gid('g', 'size'), gid('g', 'sugar'), gid('g', 'ice'), gid('g', 'toppings')
w(f"insert into option_groups (id, merchant_id, name, kind, required, max_select) values ('{size_g}', '{MERCH}', {j({'en':'Size'})}, 'single', 1, 1), ('{sugar_g}', '{MERCH}', {j({'en':'Sugar'})}, 'single', 1, 1), ('{ice_g}', '{MERCH}', {j({'en':'Ice'})}, 'single', 1, 1), ('{top_g}', '{MERCH}', {j({'en':'Toppings'})}, 'multi', 0, 8);")
opts = [f"('{gid('o','small')}', '{size_g}', {j({'en':'Small'})}, 0, 1)", f"('{gid('o','large')}', '{size_g}', {j({'en':'Large'})}, {LARGE_DELTA}, 2)"]
opts += [f"('{gid('o','sugar',c)}', '{sugar_g}', {j({'en': l, 'code': c})}, 0, {i+1})" for i, (c, l) in enumerate(SUGAR)]
opts += [f"('{gid('o','ice',c)}', '{ice_g}', {j({'en': l, 'code': c})}, 0, {i+1})" for i, (c, l) in enumerate(ICE)]
opts += [f"('{gid('o','top',n)}', '{top_g}', {j({'en': n})}, {d}, {i+1})" for i, (n, d) in enumerate(TOPPINGS)]
w('insert into options (id, group_id, name, price_delta_cents, sort) values ' + ', '.join(opts) + ';')
for i, (name, cat, price) in enumerate(PRODUCTS):
    pid = gid('p', name)
    w(f"insert into products (id, merchant_id, category_id, name, base_price_cents, sort) values ('{pid}', '{MERCH}', '{cat_id[cat]}', {j({'en': name})}, {price}, {i+1});")
    w(f"insert into product_option_groups (product_id, group_id, sort) values ('{pid}', '{size_g}', 1), ('{pid}', '{sugar_g}', 2), ('{pid}', '{ice_g}', 3), ('{pid}', '{top_g}', 4);")
w(f"insert into promo_codes (id, merchant_id, code, kind, value, max_discount_cents, min_order_cents) values ('{gid('promo','ANCHA10')}', '{MERCH}', 'ANCHA10', 'percent', 10, 100, 500);")
open(os.path.join(HERE, 'seed.sql'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
print('seed statements', len(out), 'products', len(PRODUCTS))
