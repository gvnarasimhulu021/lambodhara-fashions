import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import { supabase } from './supabaseClient';
import './styles.css';

const categories = [
  { id: 'Mens', slug: 'men', title: "Men's", path: '/category/men', note: 'Everyday pieces, made to stay', image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=1000&q=85' },
  { id: 'Womens', slug: 'women', title: "Women's", path: '/category/women', note: 'A little lovely, every day', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85' },
  { id: 'Jewellery', slug: 'jewellery', title: 'Jewellery', path: '/category/jewellery', note: 'The finishing touches', image: 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=1000&q=85' },
];

const defaultSettings = { whatsappNumber: '+918374253673', contactNumber: '+918374253673' };

const categoryName = (id) => categories.find((category) => category.id.toLowerCase() === String(id || '').toLowerCase())?.title || 'Collection';
const categoryBySlug = (slug) => categories.find((category) => category.slug === slug);
const categoryById = (id) => categories.find((category) => category.id === id);
const formatPrice = (price) => `₹${Number(price || 0).toLocaleString('en-IN')}`;
const phoneDigits = (number) => String(number || '').replace(/\D/g, '');

function parseImages(value) {
  if (Array.isArray(value)) return value.filter((image) => typeof image === 'string' && image);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter((image) => typeof image === 'string' && image);
    } catch {
      return value.replace(/^\{|\}$/g, '').split(',').map((item) => item.trim().replace(/^"|"$/g, '')).filter(Boolean);
    }
  }
  return [];
}

async function uploadImagesToCloudinary(files) {
  return Promise.all(files.map(async (file) => {
    const body = new FormData();
    body.append('file', file);
    body.append('upload_preset', import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET);

    const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/image/upload`, { method: 'POST', body });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.secure_url) {
      throw new Error(data?.error?.message || `Could not upload "${file.name}". Please try again.`);
    }
    return data.secure_url;
  }));
}

function indiaDateKey(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function indiaStartIso(daysAgo = 0) {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return new Date(`${indiaDateKey(date)}T00:00:00+05:30`).toISOString();
}

async function fetchProducts(categoryId) {
  let query = supabase.from('products').select('*').order('created_at', { ascending: false });
  if (categoryId) query = query.eq('category', categoryId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data || [];
}

async function fetchSettings() {
  const { data, error } = await supabase.from('settings').select('whatsapp_number, contact_number').eq('id', 1).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return defaultSettings;
  return {
    whatsappNumber: data.whatsapp_number || defaultSettings.whatsappNumber,
    contactNumber: data.contact_number || defaultSettings.contactNumber,
  };
}

async function fetchVisitMetrics() {
  const countQuery = (startIso) => {
    let query = supabase.from('visits').select('id', { count: 'exact', head: true });
    if (startIso) query = query.gte('visited_at', startIso);
    return query;
  };
  const [today, last7Days, total] = await Promise.all([
    countQuery(indiaStartIso(0)),
    countQuery(indiaStartIso(6)),
    countQuery(null),
  ]);
  const failure = [today, last7Days, total].find((result) => result.error);
  if (failure) throw new Error(failure.error.message);
  return { today: today.count || 0, last7Days: last7Days.count || 0, total: total.count || 0 };
}

function useSettings() {
  const [settings, setSettings] = useState(defaultSettings);
  const refreshSettings = useCallback(async () => {
    try {
      setSettings(await fetchSettings());
    } catch (error) {
      console.error(error);
    }
  }, []);

  useEffect(() => { refreshSettings(); }, [refreshSettings]);
  return { settings, refreshSettings };
}

function App() {
  const location = useLocation();
  const { settings, refreshSettings } = useSettings();

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) return;
    if (sessionStorage.getItem('lh_visit_recorded')) return;
    sessionStorage.setItem('lh_visit_recorded', '1');
    supabase.from('visits').insert({ visited_at: new Date().toISOString() }).then(({ error }) => {
      if (error) {
        console.error('Visit tracking failed:', error.message);
        sessionStorage.removeItem('lh_visit_recorded');
      }
    });
  }, [location.pathname]);

  useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<Home settings={settings} />} />
      <Route path="/shop" element={<CollectionPage settings={settings} title="Shop all" />} />
      <Route path="/category/:category" element={<CollectionPage settings={settings} />} />
      <Route path="/item/:id" element={<ProductPage settings={settings} />} />
      <Route path="/admin/*" element={<AdminApp settings={settings} onSettingsSaved={refreshSettings} />} />
      <Route path="*" element={<NotFound settings={settings} />} />
    </Routes>
  );
}

function BrandMark() {
  return (
    <>
      <img className="wordmark-idol" src="/ganesha-idol.svg" alt="" aria-hidden="true" />
      LAMBODHARA <span>FASHIONS</span>
    </>
  );
}

function Header({ settings }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="header-top">
        <Link className="wordmark" to="/" aria-label="Lambodhara Fashions home">
          <BrandMark />
        </Link>
        <span className="header-location">Vempalli, Andhra Pradesh</span>
        <div className="header-actions">
          <a className="header-phone" href={`tel:${phoneDigits(settings.contactNumber)}`}>
            {settings.contactNumber || '+91 83742 53673'}
          </a>
          <Link className="admin-login-link" to="/admin">Admin login</Link>
        </div>
        <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
      </div>
      <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
        <NavLink to="/" end onClick={() => setMenuOpen(false)}>Home</NavLink>
        <NavLink to="/category/men" onClick={() => setMenuOpen(false)}>Men&apos;s</NavLink>
        <NavLink to="/category/women" onClick={() => setMenuOpen(false)}>Women&apos;s</NavLink>
        <NavLink to="/category/jewellery" onClick={() => setMenuOpen(false)}>Jewellery</NavLink>
        <NavLink className="admin-nav-link" to="/admin" onClick={() => setMenuOpen(false)}>Admin login</NavLink>
      </nav>
    </header>
  );
}

function Footer({ settings }) {
  return (
    <footer className="site-footer">
      <div>
        <Link className="wordmark footer-wordmark" to="/"><BrandMark /></Link>
        <p>Thoughtful style, right here in Vempalli.</p>
      </div>
      <div className="footer-links">
        <a href={`tel:${phoneDigits(settings.contactNumber)}`}>Call us · {settings.contactNumber}</a>
        <Link className="footer-admin-link" to="/admin">Admin login</Link>
      </div>
      <span>© {new Date().getFullYear()} Lambodhara Fashions</span>
    </footer>
  );
}

function Layout({ settings, children }) {
  return <><Header settings={settings} /><main>{children}</main><Footer settings={settings} /></>;
}

function ProductCard({ product }) {
  const images = parseImages(product.images);
  return (
    <article className="product-card">
      <Link className="product-image-wrap" to={`/item/${product.id}`} aria-label={`View ${product.name}`}>
        {images[0] && <img src={images[0]} alt={product.name} loading="lazy" />}
        {!product.in_stock && <span className="stock-badge">Sold out</span>}
      </Link>
      <div className="product-card-info">
        <div>
          <Link className="product-name" to={`/item/${product.id}`}>{product.name}</Link>
          <p className="product-category">{categoryName(product.category)}</p>
        </div>
        <span className="product-price">{formatPrice(product.price)}</span>
      </div>
    </article>
  );
}

function SectionHeading({ eyebrow, title, linkTo, linkText }) {
  return (
    <div className="section-heading">
      <div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2></div>
      {linkTo && <Link className="text-link" to={linkTo}>{linkText}<span aria-hidden="true">↗</span></Link>}
    </div>
  );
}

function Home({ settings }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProducts()
      .then((items) => { if (active) { setProducts(items); setError(''); } })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    document.title = 'Lambodhara Fashions — Vempalli';
    return () => { active = false; };
  }, []);

  return (
    <Layout settings={settings}>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow hero-eyebrow">A little closer to home</span>
          <h1>Good things<br />look good on you.</h1>
          <p>Pieces to love, wear, and make your own. Find your next favourite at Lambodhara Fashions.</p>
          <Link className="button button-light" to="/shop">Shop all <span aria-hidden="true">↗</span></Link>
        </div>
        <div className="hero-image" role="img" aria-label="New season fashion collection" />
        <span className="hero-index">01 — 03</span>
      </section>

      <section className="collections content-width">
        <SectionHeading eyebrow="Find your thing" title="Made for your everyday" />
        <div className="collection-grid">
          {categories.map((category, index) => {
            const product = products.find((item) => item.category === category.id);
            const image = category.image || parseImages(product?.images)[0];
            return (
              <Link className="collection-card" to={category.path} key={category.id}>
                <div className={`collection-image collection-image-${category.slug}`}>
                  {image && <img src={image} alt="" loading="lazy" />}
                  <span className="collection-number">0{index + 1}</span>
                  <span className="collection-arrow" aria-hidden="true">↗</span>
                </div>
                <div className="collection-card-copy"><h3>{category.title}</h3><p>{category.note}</p></div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="latest-section content-width">
        <SectionHeading eyebrow="Just arrived" title="Latest trends" linkTo="/shop" linkText="Shop all" />
        {error ? <p className="notice notice-error">{error}</p> : (
          <div className="product-grid">
            {products.slice(0, 4).map((product) => <ProductCard product={product} key={product.id} />)}
          </div>
        )}
        {loading && !error && <p className="empty-state">Loading collection…</p>}
        {!loading && !error && products.length === 0 && <p className="empty-state">New favourites are on their way.</p>}
      </section>
      <section className="visit-note"><span className="eyebrow">A good find, just around the corner</span><p>Your next favourite is waiting in Vempalli.</p><a href={`tel:${phoneDigits(settings.contactNumber)}`}>Come say hello <span aria-hidden="true">↗</span></a></section>
    </Layout>
  );
}

function CollectionPage({ settings, title: initialTitle }) {
  const { category } = useParams();
  const categoryInfo = category ? categoryBySlug(category) : null;
  const title = initialTitle || categoryInfo?.title || 'Collection';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (category && !categoryInfo) {
      setProducts([]);
      setError('That collection could not be found.');
      setLoading(false);
      document.title = `Collection not found | Lambodhara Fashions`;
      return () => { active = false; };
    }
    setLoading(true);
    setError('');
    fetchProducts(categoryInfo?.id)
      .then((items) => { if (active) setProducts(items); })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    document.title = `${title} | Lambodhara Fashions`;
    return () => { active = false; };
  }, [category, title]);

  return (
    <Layout settings={settings}>
      <section className="collection-intro content-width">
        <span className="eyebrow">{categoryInfo ? categoryInfo.title : 'The whole collection'}</span>
        <h1>{title}</h1>
        <p>{categoryInfo ? categoryInfo.note : 'A little something for every day and every occasion.'}</p>
      </section>
      <section className="listing-section content-width">
        <div className="listing-meta"><span>{products.length} {products.length === 1 ? 'piece' : 'pieces'}</span><span>Made to be yours</span></div>
        {error ? <p className="notice notice-error">{error}</p> : loading ? <p className="loading-state">Finding your pieces…</p> : products.length ? (
          <div className="product-grid">{products.map((product) => <ProductCard product={product} key={product.id} />)}</div>
        ) : <p className="empty-state">Nothing here just yet. Check back soon for new arrivals.</p>}
      </section>
    </Layout>
  );
}

function ProductPage({ settings }) {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    let active = true;
    setProduct(null);
    setError('');
    setLoading(true);
    setActiveImage(0);
    supabase.from('products').select('*').eq('id', id).maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError || !data) {
          setError(queryError?.message || 'That item could not be found.');
          document.title = 'Item not found | Lambodhara Fashions';
        } else {
          setProduct(data);
          document.title = `${data.name} | Lambodhara Fashions`;
          document.querySelector('meta[name="description"]')?.setAttribute('content', `${data.name} at Lambodhara Fashions, Vempalli.`);
        }
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [id]);

  if (error) return <Layout settings={settings}><div className="content-width not-found"><span className="eyebrow">A little detour</span><h1>We couldn&apos;t find that piece.</h1><Link className="button button-dark" to="/shop">Browse the collection</Link></div></Layout>;
  if (loading || !product) return <Layout settings={settings}><div className="content-width loading-state">Finding your piece…</div></Layout>;

  const images = parseImages(product.images);
  const orderText = `Hi Lambodhara Fashions! I'm interested in ${product.name} (${formatPrice(product.price)}). ${window.location.href}`;
  const orderLink = `https://wa.me/${phoneDigits(settings.whatsappNumber)}?text=${encodeURIComponent(orderText)}`;
  return (
    <Layout settings={settings}>
      <div className="breadcrumbs content-width"><Link to="/">Home</Link><span>/</span><Link to={categoryById(product.category)?.path || '/shop'}>{categoryName(product.category)}</Link><span>/</span><span>{product.name}</span></div>
      <article className="product-detail content-width">
        <div className="detail-gallery">
          <div className="detail-image">{images[activeImage] && <img src={images[activeImage]} alt={product.name} />}</div>
          {images.length > 1 && <div className="thumbnail-row">{images.map((image, index) => <button type="button" className={`thumbnail ${activeImage === index ? 'is-active' : ''}`} onClick={() => setActiveImage(index)} key={image} aria-label={`View photo ${index + 1}`}><img src={image} alt="" /></button>)}</div>}
        </div>
        <div className="detail-copy">
          <span className="eyebrow">{categoryName(product.category)}</span>
          <h1>{product.name}</h1>
          <p className="detail-price">{formatPrice(product.price)}</p>
          <p className="detail-description">{product.description || 'A lovely find from Lambodhara Fashions, Vempalli.'}</p>
          {product.in_stock ? <a className="button button-dark order-button" href={orderLink} target="_blank" rel="noreferrer">Buy on WhatsApp <span aria-hidden="true">↗</span></a> : <p className="out-of-stock">Currently out of stock</p>}
          <p className="detail-contact">Questions? <a href={`tel:${phoneDigits(settings.contactNumber)}`}>Call us at {settings.contactNumber}</a></p>
          <div className="detail-note"><span>01</span><p>Thoughtfully picked, right here in Vempalli.</p></div>
        </div>
      </article>
    </Layout>
  );
}

function NotFound({ settings }) {
  return <Layout settings={settings}><div className="content-width not-found"><span className="eyebrow">Page not found</span><h1>Looks like this page took a little walk.</h1><Link className="button button-dark" to="/">Back to home</Link></div></Layout>;
}

function AdminApp({ settings, onSettingsSaved }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (active) setUser(session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setUser(session?.user ?? null);
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (user === undefined) return <div className="admin-loading">Loading secure dashboard…</div>;
  if (!user) return <AdminLogin />;
  return <AdminDashboard user={user} initialSettings={settings} onSettingsSaved={onSettingsSaved} />;
}

function AdminLogin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (authError) {
      setError(authError.message);
      setLoading(false);
    }
  }

  return (
    <main className="admin-screen">
      <form className="admin-card login-card" onSubmit={submit}>
        <Link className="wordmark" to="/"><BrandMark /></Link>
        <span className="eyebrow">Store administration</span>
        <h1>Welcome back.</h1>
        <label>Email<input type="email" autoComplete="email" placeholder="admin@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        {error && <p className="notice notice-error" role="alert">{error}</p>}
        <button className="button button-dark" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        <p className="admin-help">Use an admin user created in Supabase Authentication.</p>
        <Link className="back-store-link" to="/">← Back to shop</Link>
      </form>
    </main>
  );
}

function AdminDashboard({ user, initialSettings, onSettingsSaved }) {
  const [section, setSection] = useState('overview');
  const [products, setProducts] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const refresh = useCallback(async () => {
    const [nextProducts, nextMetrics] = await Promise.all([fetchProducts(), fetchVisitMetrics()]);
    setProducts(nextProducts);
    setMetrics(nextMetrics);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh().catch((reason) => { setError(reason.message); setLoading(false); });
  }, [refresh]);

  async function logout() {
    await supabase.auth.signOut();
  }

  async function setStock(product, inStock) {
    setError('');
    try {
      const { error: updateError } = await supabase.from('products').update({ in_stock: inStock }).eq('id', product.id);
      if (updateError) throw new Error(updateError.message);
      await refresh();
      setSuccess(`${product.name} marked ${inStock ? 'available' : 'out of stock'}.`);
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function deleteProduct(product) {
    if (!window.confirm(`Remove “${product.name}”? This permanently removes the item from your shop.`)) return;
    setError('');
    try {
      const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id);
      if (deleteError) throw new Error(deleteError.message);
      await refresh();
      setSuccess(`${product.name} was removed.`);
    } catch (reason) {
      setError(reason.message);
    }
  }

  const displayMetrics = {
    today: metrics?.today ?? 0,
    last7Days: metrics?.last7Days ?? 0,
    total: metrics?.total ?? 0,
    itemCount: products.length,
    outOfStockCount: products.filter((product) => !product.in_stock).length,
  };

  return (
    <div className="dashboard-shell">
      <aside className="admin-sidebar">
        <Link className="wordmark" to="/"><BrandMark /></Link>
        <span className="sidebar-label">Store</span>
        <button className={section === 'overview' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => setSection('overview')}>Overview</button>
        <button className={section === 'items' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => setSection('items')}>Items <span>{products.length}</span></button>
        <button className={section === 'settings' ? 'sidebar-link active' : 'sidebar-link'} onClick={() => setSection('settings')}>Settings</button>
        <div className="sidebar-bottom"><span>Signed in as <strong>{user.email}</strong></span><button className="sidebar-logout" onClick={logout}>Sign out</button><Link to="/" className="back-store-link">← View shop</Link></div>
      </aside>
      <main className="admin-main">
        <div className="admin-topbar"><span className="eyebrow">Lambodhara Fashions · Vempalli</span><span className="admin-user">Signed in as <strong>{user.email}</strong></span></div>
        {error && <p className="notice notice-error" role="alert">{error}<button aria-label="Dismiss error" onClick={() => setError('')}>×</button></p>}
        {success && <p className="notice notice-success" role="status">{success}<button aria-label="Dismiss message" onClick={() => setSuccess('')}>×</button></p>}
        {loading ? <p className="loading-state">Loading your shop…</p> : section === 'overview' ? (
          <section className="admin-content">
            <div className="admin-heading-row"><div><span className="eyebrow">Your shop at a glance</span><h1>Overview</h1></div><div className="admin-heading-actions"><Link className="button button-outline" to="/">View shop <span aria-hidden="true">↗</span></Link><button className="button button-dark" onClick={() => setSection('items')}>Manage items <span aria-hidden="true">↗</span></button></div></div>
            <div className="metrics-grid">
              <Metric title="Visits today" value={displayMetrics.today} />
              <Metric title="Visits · last 7 days" value={displayMetrics.last7Days} />
              <Metric title="Visits · all time" value={displayMetrics.total} />
              <Metric title="Items in your shop" value={displayMetrics.itemCount} />
              <Metric title="Out of stock" value={displayMetrics.outOfStockCount} />
            </div>
            <div className="admin-list-heading"><div><span className="eyebrow">Recently added</span><h2>Your items</h2></div><button className="text-link plain-button" onClick={() => setSection('items')}>See all <span>↗</span></button></div>
            <ProductManager products={products.slice(0, 4)} onEdit={() => setSection('items')} onStock={setStock} onDelete={deleteProduct} />
          </section>
        ) : section === 'items' ? (
          <ItemsSection products={products} onRefresh={refresh} onStock={setStock} onDelete={deleteProduct} onError={setError} onSuccess={setSuccess} />
        ) : (
          <SettingsSection initialSettings={settings} onSaved={async (next) => { setSettings(next); await onSettingsSaved(); setSuccess('Shop contact details updated.'); }} onError={setError} onSuccess={setSuccess} />
        )}
      </main>
    </div>
  );
}

function Metric({ title, value }) {
  return <div className="metric-card"><span>{title}</span><strong>{Number(value).toLocaleString('en-IN')}</strong></div>;
}

function ProductManager({ products, onEdit, onStock, onDelete }) {
  if (!products.length) return <p className="empty-state">No items yet. Add the first one to get started.</p>;
  return (
    <div className="admin-product-list">
      {products.map((product) => {
        const image = parseImages(product.images)[0];
        return (
          <div className="admin-product-row" key={product.id}>
            {image && <img src={image} alt="" />}
            <div className="admin-product-title"><strong>{product.name}</strong><span>{categoryName(product.category)} · {formatPrice(product.price)}</span></div>
            <span className={`admin-stock ${product.in_stock ? '' : 'is-out'}`}>{product.in_stock ? 'Available' : 'Out of stock'}</span>
            <div className="admin-product-actions">
              <button className="small-action" onClick={() => onEdit(product)}>Edit</button>
              <button className="small-action" onClick={() => onStock(product, !product.in_stock)}>{product.in_stock ? 'Mark out' : 'Mark available'}</button>
              <button className="small-action delete-action" onClick={() => onDelete(product)} aria-label={`Remove ${product.name}`}>Remove</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ItemsSection({ products, onRefresh, onStock, onDelete, onError, onSuccess }) {
  const [editing, setEditing] = useState(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingImages, setExistingImages] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);

  function startCreate() {
    setEditing(null);
    setExistingImages([]);
    setSelectedFiles([]);
    setFormOpen(true);
    onError('');
  }
  function startEdit(product) {
    setEditing(product);
    setExistingImages(parseImages(product.images));
    setSelectedFiles([]);
    setFormOpen(true);
    onError('');
  }
  function handleFiles(event) {
    const selected = Array.from(event.target.files || []);
    const room = 4 - existingImages.length - selectedFiles.length;
    if (selected.length > room) {
      onError(`You can add ${room} more photo${room === 1 ? '' : 's'} (up to four total).`);
      event.target.value = '';
      return;
    }
    setSelectedFiles([...selectedFiles, ...selected]);
    event.target.value = '';
    onError('');
  }
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (existingImages.length + selectedFiles.length < 1) {
      onError('Add at least one item photo.');
      return;
    }
    setSaving(true);
    onError('');
    try {
      const formData = new FormData(form);
      const name = String(formData.get('name') || '').trim();
      const price = Number(formData.get('price'));
      const category = String(formData.get('category') || '');
      const description = String(formData.get('description') || '').trim();

      if (!name || name.length > 100) throw new Error('Item name must be between 1 and 100 characters.');
      if (!Number.isSafeInteger(price) || price < 0 || price > 100000000) throw new Error('Enter a valid whole-number price in rupees.');
      if (!categories.some((item) => item.id === category)) throw new Error('Choose a valid category.');
      if (description.length > 2000) throw new Error('Description must be 2,000 characters or fewer.');

      const newUrls = await uploadImagesToCloudinary(selectedFiles);
      const images = [...existingImages, ...newUrls];

      if (editing) {
        const { error } = await supabase.from('products')
          .update({ name, price, category, description, images })
          .eq('id', editing.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await supabase.from('products')
          .insert({ name, price, category, description, images, in_stock: true });
        if (error) throw new Error(error.message);
      }

      await onRefresh();
      setFormOpen(false);
      onSuccess(editing ? 'Item updated.' : 'New item added.');
    } catch (reason) {
      onError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-heading-row"><div><span className="eyebrow">Your collection</span><h1>Items <span className="heading-count">{products.length}</span></h1></div><button className="button button-dark" onClick={startCreate}>Add an item <span aria-hidden="true">+</span></button></div>
      {formOpen && (
        <form className="item-editor" onSubmit={save}>
          <div className="editor-heading"><div><span className="eyebrow">{editing ? 'Make a change' : 'New arrival'}</span><h2>{editing ? 'Edit item' : 'Add an item'}</h2></div><button type="button" className="icon-button" aria-label="Close editor" onClick={() => setFormOpen(false)}>×</button></div>
          <div className="editor-fields">
            <label>Item name<input name="name" required maxLength={100} defaultValue={editing?.name || ''} placeholder="e.g. Everyday cotton shirt" /></label>
            <label>Price in rupees<input name="price" required type="number" min="0" step="1" defaultValue={editing?.price ?? ''} placeholder="1290" /></label>
            <label>Collection<select name="category" defaultValue={editing?.category || 'Womens'}>{categories.map((category) => <option value={category.id} key={category.id}>{category.title}</option>)}</select></label>
            <label className="editor-description">Description<textarea name="description" maxLength={2000} rows={3} defaultValue={editing?.description || ''} placeholder="A few words about the piece…" /></label>
            <label className="file-picker">{editing ? 'Add more photos' : 'Item photos'}<input type="file" name="images" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={handleFiles} /><small>JPG, PNG, WebP or AVIF · up to 4 photos · uploaded to Cloudinary</small></label>
          </div>
          {(existingImages.length > 0 || selectedFiles.length > 0) && <div className="editor-photos">{existingImages.map((image, index) => <div className="editor-photo" key={image}><img src={image} alt={`Photo ${index + 1}`} /><button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => setExistingImages(existingImages.filter((_, photoIndex) => photoIndex !== index))}>×</button></div>)}{selectedFiles.map((file, index) => <div className="editor-photo" key={`${file.name}-${index}`}><span>{file.name}</span><button type="button" aria-label={`Remove selected photo ${file.name}`} onClick={() => setSelectedFiles(selectedFiles.filter((_, fileIndex) => fileIndex !== index))}>×</button></div>)}</div>}
          <div className="editor-actions"><button className="button button-dark" disabled={saving}>{saving ? 'Uploading & saving…' : editing ? 'Save changes' : 'Add item'}</button><button type="button" className="text-link plain-button" onClick={() => setFormOpen(false)}>Cancel</button></div>
        </form>
      )}
      <ProductManager products={products} onEdit={startEdit} onStock={onStock} onDelete={onDelete} />
    </section>
  );
}

function SettingsSection({ initialSettings, onSaved, onError, onSuccess }) {
  const [whatsappNumber, setWhatsappNumber] = useState(initialSettings.whatsappNumber);
  const [contactNumber, setContactNumber] = useState(initialSettings.contactNumber);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    onError('');
    try {
      const { data, error } = await supabase.from('settings').upsert({
        id: 1,
        whatsapp_number: whatsappNumber.trim(),
        contact_number: contactNumber.trim(),
      }).select('whatsapp_number, contact_number').single();
      if (error) throw new Error(error.message);
      setWhatsappNumber(data.whatsapp_number);
      setContactNumber(data.contact_number);
      await onSaved({ whatsappNumber: data.whatsapp_number, contactNumber: data.contact_number });
    } catch (reason) {
      onError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordSaving(true);
    onError('');
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      setNewPassword('');
      onSuccess('Your admin password was updated.');
    } catch (reason) {
      onError(reason.message);
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <section className="admin-content">
      <div className="admin-heading-row"><div><span className="eyebrow">How customers reach you</span><h1>Settings</h1></div></div>
      <form className="settings-form" onSubmit={submit}>
        <p>These details appear on your shop and are used when customers ask about an item.</p>
        <label>WhatsApp order number<input type="tel" autoComplete="tel" value={whatsappNumber} onChange={(event) => setWhatsappNumber(event.target.value)} placeholder="+91 83742 53673" required /><small>Include your country code. Customers will use this number to ask about products.</small></label>
        <label>Shop contact number<input type="tel" autoComplete="tel" value={contactNumber} onChange={(event) => setContactNumber(event.target.value)} placeholder="+91 83742 53673" required /><small>Shown in the shop header and item pages.</small></label>
        <button className="button button-dark" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
      </form>
      <form className="settings-form" onSubmit={changePassword}>
        <p><strong>Admin password</strong></p>
        <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" required /></label>
        <button className="button button-dark" disabled={passwordSaving}>{passwordSaving ? 'Updating…' : 'Update password'}</button>
      </form>
    </section>
  );
}

const root = createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter><App /></BrowserRouter>
  </React.StrictMode>,
);

if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());
