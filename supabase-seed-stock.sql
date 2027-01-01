-- Lambodhara Fashions — Demo stock for testing all sections & filters
-- Run ONCE in Supabase Dashboard -> SQL Editor (safe to run again; never duplicates).
-- Adds 21 items to each of Mens, Womens and Jewellery (63 total), with both
-- in-stock and out-of-stock pieces so the Admin category + stock filters can be tested.
-- Your existing products and settings are left untouched.

with seed(name, category, price, description, image, in_stock, sort_order) as (
  values
  -- ===================== MENS (21) =====================
  ('Heritage Cotton Shirt', 'Mens', 1290, 'An easy, breathable cotton shirt with a relaxed fit and a timeless finish.', 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=800&q=80', true, 1),
  ('Everyday Linen Kurta', 'Mens', 1590, 'Lightweight linen and considered details make this a favourite from morning to evening.', 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80', true, 2),
  ('Classic Oxford Shirt', 'Mens', 1450, 'A crisp wardrobe staple cut from soft, breathable Oxford cotton.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80', true, 3),
  ('Weekend Denim Shirt', 'Mens', 1690, 'Washed indigo denim with a easygoing drape for casual days.', 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=800&q=80', true, 4),
  ('Tailored Nehru Jacket', 'Mens', 2490, 'Structured festive layering with clean lines and a refined finish.', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80', true, 5),
  ('Pure Cotton Casual Shirt', 'Mens', 1190, 'Soft everyday cotton with a comfortable collar and easy fit.', 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80', true, 6),
  ('Soft Knit Crew Tee', 'Mens', 790, 'A fine-gauge knit tee that layers neatly or works on its own.', 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80', true, 7),
  ('Essential White Tee', 'Mens', 690, 'Heavyweight cotton with a clean neckline that holds its shape.', 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80', true, 8),
  ('Cozy Fleece Hoodie', 'Mens', 1890, 'Brushed inner fleece and a relaxed hood for cooler evenings.', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80', true, 9),
  ('Slim Fit Indigo Jeans', 'Mens', 1990, 'Stretch denim with a neat taper and a classic five-pocket finish.', 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80', true, 10),
  ('Lightweight Field Jacket', 'Mens', 2790, 'A versatile utility jacket with roomy pockets and a soft handfeel.', 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80', true, 11),
  ('Festive Silk Kurta', 'Mens', 2190, 'A subtly lustrous silk-blend kurta made for celebrations.', 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=800&q=80', true, 12),
  ('Checkered Flannel Shirt', 'Mens', 1390, 'Brushed flannel in a soft check for laid-back weekends.', 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=800&q=80', false, 13),
  ('Linen Blend Trousers', 'Mens', 1790, 'Airy, tailored trousers with an easy elasticated waist.', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80', false, 14),
  ('Solid Polo Shirt', 'Mens', 990, 'Pique cotton polo with a clean collar and subtle finish.', 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=800&q=80', true, 15),
  ('Embroidered Bandhgala', 'Mens', 3290, 'A statement mandarin-collar piece with delicate tonal embroidery.', 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=800&q=80', false, 16),
  ('Relaxed Chino Pants', 'Mens', 1690, 'Cotton twill chinos with a soft, lived-in feel from day one.', 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80', true, 17),
  ('Textured Overshirt', 'Mens', 2090, 'A baby-soft textured overshirt for effortless layering.', 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=800&q=80', true, 18),
  ('Cotton Blend Sweatshirt', 'Mens', 1590, 'Relaxed fit with ribbed cuffs and a cosy brushed interior.', 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=800&q=80', false, 19),
  ('Traditional Dhoti Set', 'Mens', 2590, 'A graceful traditional ensemble in breathable woven cotton.', 'https://images.unsplash.com/photo-1617127365659-c47fa864d8bc?auto=format&fit=crop&w=800&q=80', true, 20),
  ('Everyday Utility Shirt', 'Mens', 1250, 'Hardworking cotton with chest pockets and a relaxed drape.', 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=800&q=80', true, 21),

  -- ===================== WOMENS (21) =====================
  ('Garden Party Saree', 'Womens', 3290, 'A softly draped statement in a fresh floral print, made for celebrations and slow Sundays.', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80', true, 22),
  ('Soft Weave Kurta Set', 'Womens', 2490, 'A versatile, beautifully textured kurta set with an easy, flattering silhouette.', 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80', true, 23),
  ('Everyday Cotton Dress', 'Womens', 1890, 'Light, breathable cotton with a gentle waist and a easygoing swing.', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80', true, 24),
  ('Festive Banarasi Saree', 'Womens', 4590, 'Rich woven borders and a graceful fall for weddings and special evenings.', 'https://images.unsplash.com/photo-1617633150878-7df1d12a9a57?auto=format&fit=crop&w=800&q=80', true, 25),
  ('Floral Midi Dress', 'Womens', 2290, 'A cheerful printed midi with soft gathers and a comfortable fit.', 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80', true, 26),
  ('Evening Slip Dress', 'Womens', 1990, 'Fluid, understated and effortlessly elegant after dark.', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80', true, 27),
  ('Tiered Summer Dress', 'Womens', 2190, 'Breezy tiers and sunlit colour for long afternoons.', 'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?auto=format&fit=crop&w=800&q=80', true, 28),
  ('Linen Blend Kurta', 'Womens', 1790, 'Cool linen with subtle detailing and a clean straight cut.', 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80', true, 29),
  ('Handloom Cotton Saree', 'Womens', 3690, 'Artisan-woven cotton with a soft texture and timeless stripes.', 'https://images.unsplash.com/photo-1609505848912-b7c3b8b4beda?auto=format&fit=crop&w=800&q=80', true, 30),
  ('Embroidered Anarkali', 'Womens', 3490, 'A flowing silhouette finished with delicate tone-on-tone embroidery.', 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80', true, 31),
  ('Casual Wrap Dress', 'Womens', 1690, 'An easy tie waist and soft print that works from morning to dinner.', 'https://images.unsplash.com/photo-1550614000-4895a10e1bfd?auto=format&fit=crop&w=800&q=80', true, 32),
  ('Silk Blend Salwar Suit', 'Womens', 2990, 'A softly gleaming suit with a graceful dupatta.', 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80', false, 33),
  ('Printed Chiffon Saree', 'Womens', 3190, 'Featherlight chiffon with a fluid drape and delicate print.', 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80', false, 34),
  ('Boho Maxi Dress', 'Womens', 2590, 'Relaxed, flowing and full of easy movement.', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80', true, 35),
  ('Pastel Organza Saree', 'Womens', 4290, 'Sheer organza with a soft sheen and refined border.', 'https://images.unsplash.com/photo-1617633150878-7df1d12a9a57?auto=format&fit=crop&w=800&q=80', true, 36),
  ('Pleated Midi Skirt Set', 'Womens', 2390, 'Crisp pleats paired with a matching fitted top.', 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=800&q=80', false, 37),
  ('Cotton Co-ord Set', 'Womens', 2090, 'Easy matching separates to wear together or mix and match.', 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=800&q=80', true, 38),
  ('Woven Kalamkari Saree', 'Womens', 3890, 'Hand-inspired motifs on breathable cotton for an artisanal look.', 'https://images.unsplash.com/photo-1609505848912-b7c3b8b4beda?auto=format&fit=crop&w=800&q=80', true, 39),
  ('Festive Lehenga Choli', 'Womens', 5490, 'A full-circle skirt with rich detailing for grand occasions.', 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=800&q=80', false, 40),
  ('Classic Shirt Dress', 'Womens', 1790, 'A tailored shirt silhouette with a soft, easy belt.', 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=800&q=80', true, 41),
  ('Soft Rayon Palazzo Set', 'Womens', 1950, 'Fluid palazzos and a matching kurta for all-day comfort.', 'https://images.unsplash.com/photo-1550614000-4895a10e1bfd?auto=format&fit=crop&w=800&q=80', true, 42),

  -- ===================== JEWELLERY (21) =====================
  ('Traditional Gold Necklace Set', 'Jewellery', 8900, 'A complete gold-toned set with a statement necklace and matching earrings.', 'https://images.unsplash.com/photo-1650455221359-3aebf920bcc5?auto=format&fit=crop&w=800&q=80', true, 43),
  ('Everyday Gold Hoops', 'Jewellery', 690, 'A polished pair of lightweight hoops that goes with absolutely everything.', 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80', true, 44),
  ('Petal Charm Necklace', 'Jewellery', 890, 'A delicate finishing touch with a petite floral charm and an adjustable chain.', 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=800&q=80', true, 45),
  ('Temple Jhumka Earrings', 'Jewellery', 1250, 'Traditional bell-shaped jhumkas with intricate detailing.', 'https://images.unsplash.com/photo-1640183298005-3a4497cc6a37?auto=format&fit=crop&w=800&q=80', true, 46),
  ('Gold Bangle Pair', 'Jewellery', 1890, 'A matching pair of glossy bangles for daily wear or gifting.', 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80', true, 47),
  ('Delicate Chain Pendant', 'Jewellery', 790, 'A minimal everyday pendant on a fine, luminous chain.', 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80', true, 48),
  ('Pearl Drop Earrings', 'Jewellery', 990, 'Soft lustre and a gentle drop for understated elegance.', 'https://images.unsplash.com/photo-1758995115857-2de1eb6283d0?auto=format&fit=crop&w=800&q=80', true, 49),
  ('Antique Gold Choker', 'Jewellery', 3490, 'A close-set choker with vintage-inspired texture.', 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&q=80', true, 50),
  ('Bridal Kundan Set', 'Jewellery', 6990, 'An ornate bridal necklace and earring ensemble for the big day.', 'https://images.unsplash.com/photo-1650455221359-3aebf920bcc5?auto=format&fit=crop&w=800&q=80', true, 51),
  ('Layered Beaded Necklace', 'Jewellery', 1190, 'Warm beads arranged in an easy layered drape.', 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=800&q=80', true, 52),
  ('Silver Tone Anklets', 'Jewellery', 590, 'Light, delicate anklets with a subtle shine.', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80', true, 53),
  ('Gold Coin Pendant', 'Jewellery', 1490, 'A classic coin motif framed in a polished gold-tone setting.', 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80', false, 54),
  ('Filigree Stud Earrings', 'Jewellery', 850, 'Fine openwork studs that catch the light beautifully.', 'https://images.unsplash.com/photo-1601121141499-17ae80afc03a?auto=format&fit=crop&w=800&q=80', false, 55),
  ('Bridal Jhumka Set', 'Jewellery', 2790, 'Matching jhumkas and maang tikka for festive ceremonies.', 'https://images.unsplash.com/photo-1640183298005-3a4497cc6a37?auto=format&fit=crop&w=800&q=80', true, 56),
  ('Pearl & Gold Necklace', 'Jewellery', 2290, 'Soft pearls paired with warm gold accents for a timeless look.', 'https://images.unsplash.com/photo-1721103418312-b0057a8c31c2?auto=format&fit=crop&w=800&q=80', true, 57),
  ('Stackable Gold Rings', 'Jewellery', 1090, 'A set of slim bands designed to wear stacked or solo.', 'https://images.unsplash.com/photo-1626784215013-13322cb0e471?auto=format&fit=crop&w=800&q=80', true, 58),
  ('Double Necklace Set', 'Jewellery', 2590, 'Two coordinated chains for an effortless layered look.', 'https://images.unsplash.com/photo-1727947074642-0bd47ef70b58?auto=format&fit=crop&w=800&q=80', false, 59),
  ('Traditional Maang Tikka', 'Jewellery', 1350, 'A graceful forehead pendant to complete a traditional ensemble.', 'https://images.unsplash.com/photo-1611652022419-a9419f74343d?auto=format&fit=crop&w=800&q=80', true, 60),
  ('Minimal Gold Cuff', 'Jewellery', 990, 'A sleek open cuff with a soft brushed finish.', 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=800&q=80', true, 61),
  ('Festive Earring Set', 'Jewellery', 1650, 'Three coordinated pairs to match every festive outfit.', 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80', false, 62),
  ('Heirloom Gold Haar', 'Jewellery', 7900, 'A long, ornate necklace made to be passed down through generations.', 'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=800&q=80', true, 63)
)
insert into public.products (name, category, price, description, images, in_stock, created_at)
select
  s.name, s.category, s.price, s.description,
  array[s.image],
  s.in_stock,
  now() - (s.sort_order * interval '2 hours')
from seed s
where not exists (
  select 1 from public.products p
  where p.name = s.name and p.category = s.category
);
