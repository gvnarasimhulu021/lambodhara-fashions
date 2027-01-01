import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useParams,
} from 'react-router-dom';
import { supabase } from './supabaseClient';
import { SettingsProvider, defaultSettings, useSettings } from './settingsContext';
import './styles.css';

const categories = [
  { id: 'Mens', slug: 'men', title: "Men's", path: '/category/men', note: 'Everyday pieces, made to stay', image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=1000&q=85', imageClass: 'object-cover object-top' },
  { id: 'Womens', slug: 'women', title: "Women's", path: '/category/women', note: 'A little lovely, every day', image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85', imageClass: 'object-cover object-center' },
  { id: 'Jewellery', slug: 'jewellery', title: 'Jewellery', path: '/category/jewellery', note: 'The finishing touches', image: 'https://images.unsplash.com/photo-1650455221359-3aebf920bcc5?auto=format&fit=crop&w=1400&q=90', imageClass: 'object-cover object-center' },
];

const categoryName = (id) => categories.find((category) => category.id.toLowerCase() === String(id || '').toLowerCase())?.title || 'Collection';
const categoryBySlug = (slug) => categories.find((category) => category.slug === slug);
const categoryById = (id) => categories.find((category) => category.id === id);
const formatPrice = (price) => `₹${Number(price || 0).toLocaleString('en-IN')}`;
const phoneDigits = (number) => String(number || '').replace(/\D/g, '');

function whatsappDigits(number) {
  let digits = String(number || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = digits.replace(/^0+/, '');
  if (digits.length === 10) digits = `91${digits}`;
  return digits || phoneDigits(defaultSettings.whatsapp_number);
}

function externalUrl(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function buildWhatsAppMessage(template, product, shopName) {
  const source = String(template || '').trim() || defaultSettings.whatsapp_message_template;
  return source
    .replaceAll('{product_name}', product.name)
    .replaceAll('{price}', formatPrice(product.price))
    .replaceAll('{url}', window.location.href)
    .replaceAll('{shop_name}', shopName || defaultSettings.shop_name);
}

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

function App() {
  const location = useLocation();
  const { settings } = useSettings();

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
      <Route path="/" element={<Home />} />
      <Route path="/shop" element={<CollectionPage title="Shop all" />} />
      <Route path="/category/:category" element={<CollectionPage />} />
      <Route path="/item/:id" element={<ProductPage />} />
      <Route path="/admin/*" element={<AdminApp />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

function BrandMark() {
  const { settings } = useSettings();
  const name = settings.shop_name || defaultSettings.shop_name;
  const words = name.toUpperCase().split(/\s+/).filter(Boolean);
  const lastWord = words.length > 1 ? words.pop() : '';
  return (
    <>
      <img className="wordmark-idol" src="/ganesha-idol.svg" alt="" aria-hidden="true" />
      {lastWord ? <>{words.join(' ')} <span>{lastWord}</span></> : name}
    </>
  );
}

function SignOutIcon() {
  return (
    <svg className="sign-out-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

function Header() {
  const { settings } = useSettings();
  return (
    <header className="site-header">
      {settings.announcement_text && (
        <div className="announcement-bar" role="region" aria-label="Shop announcement">{settings.announcement_text}</div>
      )}
      <div className="header-top">
        <Link className="wordmark" to="/" aria-label={`${settings.shop_name} home`}>
          <BrandMark />
        </Link>
        <span className="header-location">{settings.location}</span>
        <div className="header-actions">
          <a className="header-phone" href={`tel:${phoneDigits(settings.contact_number)}`}>
            {settings.contact_number}
          </a>
          <Link className="admin-login-link" to="/admin">Admin login</Link>
        </div>
      </div>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/category/men">Men&apos;s</NavLink>
        <NavLink to="/category/women">Women&apos;s</NavLink>
        <NavLink to="/category/jewellery">Jewellery</NavLink>
        <NavLink className="admin-nav-link" to="/admin">Admin login</NavLink>
      </nav>
    </header>
  );
}

function PhoneIcon() {
  return (
    <svg className="footer-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M6.62 10.79a15.05 15.05 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.02-.24c1.12.37 2.33.57 3.57.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1.02l-2.2 2.2Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className="footer-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Footer() {
  const { settings } = useSettings();
  const instagramHref = externalUrl(settings.instagram_url);
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <Link className="wordmark footer-wordmark" to="/"><BrandMark /></Link>
        <p>{settings.tagline}</p>
        <p>{settings.address}</p>
        <p>{settings.business_hours}</p>
      </div>
      <div className="footer-links">
        <a className="footer-contact-link" href={`tel:${phoneDigits(settings.contact_number)}`}>
          <PhoneIcon />
          <span>Call us · {settings.contact_number}</span>
        </a>
        {instagramHref && (
          <a className="footer-contact-link" href={instagramHref} target="_blank" rel="noreferrer">
            <InstagramIcon />
            <span>Follow on Instagram</span>
          </a>
        )}
        <Link className="footer-admin-link" to="/admin">Admin login</Link>
      </div>
      <span>© {new Date().getFullYear()} {settings.shop_name}</span>
    </footer>
  );
}

function Layout({ children }) {
  return <><Header /><main>{children}</main><Footer /></>;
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

function Home() {
  const { settings } = useSettings();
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
    return () => { active = false; };
  }, []);

  useEffect(() => {
    document.title = `${settings.shop_name} — ${settings.location}`;
  }, [settings.shop_name, settings.location]);

  return (
    <Layout>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow hero-eyebrow">{settings.tagline}</span>
          <h1>{settings.hero_title}</h1>
          <p>{settings.hero_subtitle}</p>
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
                  {image && <img className={category.imageClass} src={image} alt={category.title} loading="lazy" />}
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
      <section className="visit-note"><span className="eyebrow">{settings.business_hours}</span><p>Your next favourite is waiting in {settings.location}.</p><a href={`tel:${phoneDigits(settings.contact_number)}`}>Come say hello <span aria-hidden="true">↗</span></a></section>
    </Layout>
  );
}

function CollectionPage({ title: initialTitle }) {
  const { settings } = useSettings();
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
      document.title = `Collection not found | ${settings.shop_name}`;
      return () => { active = false; };
    }
    setLoading(true);
    setError('');
    fetchProducts(categoryInfo?.id)
      .then((items) => { if (active) setProducts(items); })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    document.title = `${title} | ${settings.shop_name}`;
    return () => { active = false; };
  }, [category, title, settings.shop_name]);

  return (
    <Layout>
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

function ProductPage() {
  const { settings } = useSettings();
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
          document.title = `Item not found | ${settings.shop_name}`;
        } else {
          setProduct(data);
          document.title = `${data.name} | ${settings.shop_name}`;
          document.querySelector('meta[name="description"]')?.setAttribute('content', `${data.name} at ${settings.shop_name}, ${settings.location}.`);
        }
      })
      .finally(() => { if (active) setLoading(false); });

    return () => { active = false; };
  }, [id, settings.shop_name, settings.location]);

  if (error) return <Layout><div className="content-width not-found"><span className="eyebrow">A little detour</span><h1>We couldn&apos;t find that piece.</h1><Link className="button button-dark" to="/shop">Browse the collection</Link></div></Layout>;
  if (loading || !product) return <Layout><div className="content-width loading-state">Finding your piece…</div></Layout>;

  const images = parseImages(product.images);
  const orderText = buildWhatsAppMessage(settings.whatsapp_message_template, product, settings.shop_name);
  const orderLink = `https://wa.me/${whatsappDigits(settings.whatsapp_number)}?text=${encodeURIComponent(orderText)}`;
  return (
    <Layout>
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
          <p className="detail-description">{product.description || `A lovely find from ${settings.shop_name}, ${settings.location}.`}</p>
          {product.in_stock ? <a className="button button-dark order-button" href={orderLink} target="_blank" rel="noreferrer">Buy on WhatsApp <span aria-hidden="true">↗</span></a> : <p className="out-of-stock">Currently out of stock</p>}
          <p className="detail-contact">Questions? <a href={`tel:${phoneDigits(settings.contact_number)}`}>Call us at {settings.contact_number}</a></p>
          <div className="detail-note"><span>01</span><p>Thoughtfully picked, right here in {settings.location}.</p></div>
        </div>
      </article>
    </Layout>
  );
}

function NotFound() {
  return <Layout><div className="content-width not-found"><span className="eyebrow">Page not found</span><h1>Looks like this page took a little walk.</h1><Link className="button button-dark" to="/">Back to home</Link></div></Layout>;
}

function AdminApp() {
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
  return <AdminDashboard user={user} />;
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

function AdminDashboard({ user }) {
  const { settings } = useSettings();
  const [section, setSection] = useState('overview');
  const [products, setProducts] = useState([]);
  const [metrics, setMetrics] = useState(null);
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
        <div className="sidebar-bottom"><span>Signed in as <strong>{user.email}</strong></span><button className="sidebar-logout" onClick={logout}>Sign out</button></div>
      </aside>
      <main className="admin-main">
        <div className="admin-topbar">
          <span className="eyebrow">{settings.shop_name}</span>
          <span className="admin-user">Signed in as <strong>{user.email}</strong></span>
          <button type="button" className="mobile-sign-out" onClick={logout}><SignOutIcon />Sign out</button>
        </div>
        {error && <p className="notice notice-error" role="alert">{error}<button type="button" aria-label="Dismiss error" onClick={() => setError('')}>×</button></p>}
        {success && <p className="notice notice-success" role="status">{success}<button type="button" aria-label="Dismiss message" onClick={() => setSuccess('')}>×</button></p>}
        {loading ? <p className="loading-state">Loading your shop…</p> : section === 'overview' ? (
          <section className="admin-content">
            <div className="admin-heading-row"><div><span className="eyebrow">Your shop at a glance</span><h1>Overview</h1></div><div className="admin-heading-actions"><button className="button button-dark" onClick={() => setSection('items')}>Manage items <span aria-hidden="true">↗</span></button></div></div>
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
          <SettingsSection />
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
            <span className={`admin-stock ${product.in_stock ? '' : 'is-out'}`}>{product.in_stock ? 'In stock' : 'Out of stock'}</span>
            <div className="admin-product-actions">
              <button type="button" className="small-action" onClick={() => onEdit(product)}>Edit</button>
              <button type="button" className={`small-action stock-action ${product.in_stock ? '' : 'is-in-stock'}`} onClick={() => onStock(product, !product.in_stock)}>{product.in_stock ? 'Mark as out of stock' : 'Mark as in stock'}</button>
              <button type="button" className="small-action delete-action" onClick={() => onDelete(product)} aria-label={`Remove ${product.name}`}>Remove</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SelectedPhotoPreview({ file, index, onRemove }) {
  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <div className="editor-photo">
      {previewUrl && <img src={previewUrl} alt={`New photo ${index + 1}`} />}
      <span className="editor-photo-badge">New {index + 1}</span>
      <button type="button" aria-label={`Remove selected photo ${index + 1}`} onClick={onRemove}>×</button>
    </div>
  );
}

function CameraIcon() {
  return (
    <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  );
}

function GalleryIcon() {
  return (
    <svg className="upload-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <path d="M21 15l-5-5L5 21" />
    </svg>
  );
}

function ItemsSection({ products, onRefresh, onStock, onDelete, onError, onSuccess }) {
  const [editing, setEditing] = useState(undefined);
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingImages, setExistingImages] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('all');

  const categoryTabs = [{ id: 'All', title: 'All' }, ...categories.map((category) => ({ id: category.id, title: category.title }))];
  const categoryProducts = categoryFilter === 'All' ? products : products.filter((product) => product.category === categoryFilter);
  // Keep in-stock items first, out-of-stock items grouped at the bottom
  const sortedProducts = [...categoryProducts].sort((a, b) => Number(!a.in_stock) - Number(!b.in_stock));
  const stockCounts = {
    all: categoryProducts.length,
    in: categoryProducts.filter((product) => product.in_stock).length,
    out: categoryProducts.filter((product) => !product.in_stock).length,
  };
  const visibleProducts = stockFilter === 'all' ? sortedProducts : sortedProducts.filter((product) => (stockFilter === 'in' ? product.in_stock : !product.in_stock));

  function selectCategory(id) {
    setCategoryFilter(id);
    setStockFilter('all');
  }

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
    const input = event.currentTarget;
    const selected = Array.from(input.files || []);
    if (!selected.length) return;
    const room = 4 - existingImages.length - selectedFiles.length;
    if (selected.length > room) {
      onError(room <= 0
        ? 'You can add up to 4 photos per item. Remove one to add another.'
        : `You can add ${room} more photo${room === 1 ? '' : 's'} (up to four total).`);
      input.value = '';
      return;
    }
    setSelectedFiles([...selectedFiles, ...selected]);
    input.value = '';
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
      setCategoryFilter(category);
      setStockFilter('all');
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
            <div className="file-picker">
              <span className="file-picker-label">{editing ? 'Item photos' : 'Item photos'}</span>
              <div className="photo-upload-buttons">
                <label className="photo-upload-button">
                  <CameraIcon />
                  <span>Take Photo</span>
                  <input type="file" accept="image/*" capture="environment" aria-label="Take Photo" onChange={handleFiles} />
                </label>
                <label className="photo-upload-button">
                  <GalleryIcon />
                  <span>Choose from Gallery</span>
                  <input type="file" accept="image/*" multiple aria-label="Choose from Gallery" onChange={handleFiles} />
                </label>
              </div>
              <small>Up to 4 photos ({existingImages.length + selectedFiles.length}/4 added) · uploaded to Cloudinary when you save</small>
            </div>
          </div>
          {(existingImages.length > 0 || selectedFiles.length > 0) && <div className="editor-photos">{existingImages.map((image, index) => <div className="editor-photo" key={image}><img src={image} alt={`Photo ${index + 1}`} /><button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => setExistingImages(existingImages.filter((_, photoIndex) => photoIndex !== index))}>×</button></div>)}{selectedFiles.map((file, index) => <SelectedPhotoPreview key={`${file.name}-${file.lastModified}-${index}`} file={file} index={index} onRemove={() => setSelectedFiles(selectedFiles.filter((_, fileIndex) => fileIndex !== index))} />)}</div>}
          <div className="editor-actions"><button className="button button-dark" disabled={saving}>{saving ? 'Uploading & saving…' : editing ? 'Save changes' : 'Add item'}</button><button type="button" className="text-link plain-button" onClick={() => setFormOpen(false)}>Cancel</button></div>
        </form>
      )}
      <div className="category-filter-tabs" role="group" aria-label="Filter items by category">
        {categoryTabs.map((tab) => (
          <button key={tab.id} type="button" className={`category-filter-tab ${categoryFilter === tab.id ? 'active' : ''}`} aria-pressed={categoryFilter === tab.id} onClick={() => selectCategory(tab.id)}>
            {tab.title} <span>({tab.id === 'All' ? products.length : products.filter((product) => product.category === tab.id).length})</span>
          </button>
        ))}
      </div>
      <div className="stock-filter-row" role="group" aria-label="Filter items by stock status">
        <span className="stock-filter-label">Stock</span>
        {[
          { id: 'all', title: 'All stock' },
          { id: 'in', title: 'In stock' },
          { id: 'out', title: 'Out of stock' },
        ].map((option) => (
          <button key={option.id} type="button" className={`stock-filter-chip ${stockFilter === option.id ? 'active' : ''}`} aria-pressed={stockFilter === option.id} onClick={() => setStockFilter(option.id)}>
            {option.title} <span>({stockCounts[option.id]})</span>
          </button>
        ))}
      </div>
      {visibleProducts.length === 0 ? (
        <div className="empty-state">
          <p>{categoryFilter === 'All' && stockFilter === 'all'
            ? 'No items yet. Add the first one to get started.'
            : `No ${stockFilter === 'in' ? 'in-stock ' : stockFilter === 'out' ? 'out-of-stock ' : ''}${categoryFilter === 'All' ? '' : `${categories.find((category) => category.id === categoryFilter)?.title} `}items found.`}</p>
          {(categoryFilter !== 'All' || stockFilter !== 'all') && (
            <button type="button" className="small-action" onClick={() => { setCategoryFilter('All'); setStockFilter('all'); }}>Show all items</button>
          )}
        </div>
      ) : (
        <ProductManager products={visibleProducts} onEdit={startEdit} onStock={onStock} onDelete={onDelete} />
      )}
    </section>
  );
}

function SettingsSection() {
  const { settings, loading, settingsError, saveSettings } = useSettings();
  const [form, setForm] = useState(() => ({ ...settings }));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState(false);
  const successTimerRef = useRef(null);

  const [newPassword, setNewPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState({ error: '', success: '' });

  useEffect(() => {
    setForm({ ...settings });
  }, [settings]);

  useEffect(() => () => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
  }, []);

  function updateField(field) {
    return (event) => {
      const { value } = event.target;
      setForm((current) => ({ ...current, [field]: value }));
      setSaved(false);
    };
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaved(false);
    try {
      await saveSettings(form);
      setSaved(true);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => setSaved(false), 6000);
    } catch (reason) {
      setSaveError(reason.message);
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordSaving(true);
    setPasswordNotice({ error: '', success: '' });
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      setNewPassword('');
      setPasswordNotice({ error: '', success: 'Your admin password was updated.' });
    } catch (reason) {
      setPasswordNotice({ error: reason.message, success: '' });
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <section className="admin-content settings-admin">
      <div className="admin-heading-row"><div><span className="eyebrow">Customize your website</span><h1>Settings</h1></div></div>
      <p className="settings-intro">Everything on your storefront updates from these settings. Leave an optional field blank to use the default (or hide it for announcement and Instagram).</p>
      {!loading && settingsError && (
        <p className="notice notice-error" role="alert">Couldn&apos;t load saved settings from Supabase ({settingsError}). Showing default values — saving will create/update row 1.</p>
      )}
      <form className="settings-groups" onSubmit={submit}>
        <section className="settings-group">
          <div className="settings-group-heading">
            <h2>Contact &amp; WhatsApp</h2>
            <p>Numbers customers call or message, and the pre-filled WhatsApp order text.</p>
          </div>
          <div className="settings-grid">
            <label>WhatsApp order number
              <input type="tel" autoComplete="tel" value={form.whatsapp_number} onChange={updateField('whatsapp_number')} placeholder={defaultSettings.whatsapp_number} />
              <small>Include country code (e.g. +91 83742 53673). 10-digit numbers automatically get +91.</small>
            </label>
            <label>Shop contact number
              <input type="tel" autoComplete="tel" value={form.contact_number} onChange={updateField('contact_number')} placeholder={defaultSettings.contact_number} />
              <small>Shown in the header, footer, and product pages for calls.</small>
            </label>
            <label className="settings-full">WhatsApp message template
              <textarea rows={3} value={form.whatsapp_message_template} onChange={updateField('whatsapp_message_template')} placeholder={defaultSettings.whatsapp_message_template} />
              <small>Placeholders: <code>{'{product_name}'}</code> = item name, <code>{'{price}'}</code> = item price, <code>{'{url}'}</code> = item link.</small>
            </label>
          </div>
        </section>

        <section className="settings-group">
          <div className="settings-group-heading">
            <h2>Shop Details</h2>
            <p>Your brand name and how customers find and reach your shop.</p>
          </div>
          <div className="settings-grid">
            <label>Shop name
              <input type="text" value={form.shop_name} onChange={updateField('shop_name')} placeholder={defaultSettings.shop_name} />
              <small>Appears in the header, footer, browser tab, and admin dashboard.</small>
            </label>
            <label>Tagline
              <input type="text" value={form.tagline} onChange={updateField('tagline')} placeholder={defaultSettings.tagline} />
              <small>Shown under your logo in the footer and above the hero title.</small>
            </label>
            <label>Location (short)
              <input type="text" value={form.location} onChange={updateField('location')} placeholder={defaultSettings.location} />
              <small>Shown in the top header bar.</small>
            </label>
            <label>Business hours
              <input type="text" value={form.business_hours} onChange={updateField('business_hours')} placeholder={defaultSettings.business_hours} />
              <small>Example: Open daily · 10:00 AM – 8:00 PM</small>
            </label>
            <label className="settings-full">Full address
              <textarea rows={2} value={form.address} onChange={updateField('address')} placeholder={defaultSettings.address} />
              <small>Street / shop address shown in the footer.</small>
            </label>
            <label className="settings-full">Instagram URL (optional)
              <input type="text" inputMode="url" value={form.instagram_url} onChange={updateField('instagram_url')} placeholder="https://instagram.com/yourshop" />
              <small>Leave empty to hide the Instagram link in the footer.</small>
            </label>
          </div>
        </section>

        <section className="settings-group">
          <div className="settings-group-heading">
            <h2>Storefront Content</h2>
            <p>Announcement banner and the main Home page hero text.</p>
          </div>
          <div className="settings-grid">
            <label className="settings-full">Top announcement bar (optional)
              <input type="text" value={form.announcement_text} onChange={updateField('announcement_text')} placeholder="e.g. Free delivery in Vempalli on orders above ₹999!" />
              <small>Shown as a green bar at the very top of every page. Leave empty to hide it.</small>
            </label>
            <label className="settings-full">Hero title
              <textarea rows={2} value={form.hero_title} onChange={updateField('hero_title')} placeholder={defaultSettings.hero_title} />
              <small>Main large heading on the Home page. Press Enter to add a line break.</small>
            </label>
            <label className="settings-full">Hero subtitle
              <textarea rows={3} value={form.hero_subtitle} onChange={updateField('hero_subtitle')} placeholder={defaultSettings.hero_subtitle} />
              <small>Short description shown under the hero heading.</small>
            </label>
          </div>
        </section>

        <div className="settings-save-bar">
          {saveError && <p className="notice notice-error" role="alert">{saveError}<button type="button" aria-label="Dismiss error" onClick={() => setSaveError('')}>×</button></p>}
          {saved && <p className="notice notice-success" role="status">Saved successfully!<button type="button" aria-label="Dismiss message" onClick={() => setSaved(false)}>×</button></p>}
          <div className="settings-save-actions">
            <button type="submit" className="button button-dark" disabled={saving}>{saving ? 'Saving…' : 'Save settings'}</button>
            <span>{saving ? 'Saving to Supabase…' : 'Changes go live on your shop right after saving.'}</span>
          </div>
        </div>
      </form>

      <form className="settings-form password-form" onSubmit={changePassword}>
        <p><strong>Admin password</strong></p>
        {passwordNotice.error && <div className="notice notice-error password-notice" role="alert">{passwordNotice.error}</div>}
        {passwordNotice.success && <div className="notice notice-success password-notice" role="status">{passwordNotice.success}</div>}
        <label>New password<input type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="At least 8 characters" required /></label>
        <button className="button button-dark" disabled={passwordSaving}>{passwordSaving ? 'Updating…' : 'Update password'}</button>
      </form>
    </section>
  );
}

const root = createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
      <SettingsProvider>
        <App />
      </SettingsProvider>
    </BrowserRouter>
  </React.StrictMode>,
);

if (import.meta.hot) import.meta.hot.dispose(() => root.unmount());

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').then((registration) => {
      console.log('Service worker registered:', registration);
    }).catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
