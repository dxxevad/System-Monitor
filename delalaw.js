// ===== DATA =====
let listings = JSON.parse(localStorage.getItem('delalaw_listings') || '[]');
let myListingIds = JSON.parse(localStorage.getItem('delalaw_mine') || '[]');
let currentCategory = 'All';
let currentSearch = '';

function save() {
  localStorage.setItem('delalaw_listings', JSON.stringify(listings));
  localStorage.setItem('delalaw_mine', JSON.stringify(myListingIds));
}

// ===== TOAST =====
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2800);
}

// ===== VIEW ROUTING =====
function showView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById(`view-${name}`).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'home') renderListings();
  if (name === 'my-listings') renderMyListings();
}

// ===== EMOJI PICKER =====
document.getElementById('emoji-picker').addEventListener('click', e => {
  const chars = [...e.currentTarget.textContent.trim()].filter(c => /\p{Emoji}/u.test(c));
  const rect = e.currentTarget.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const width = rect.width;
  const idx = Math.floor((x / width) * chars.length);
  if (chars[idx]) document.getElementById('post-emoji').value = chars[idx];
});

// ===== POST MODAL =====
function openPostModal() {
  document.getElementById('post-modal').classList.add('open');
}
function closePostModal() {
  document.getElementById('post-modal').classList.remove('open');
}
document.getElementById('post-modal').addEventListener('click', e => {
  if (e.target === e.currentTarget) closePostModal();
});

// ===== POST AN AD =====
function postAd() {
  const title = document.getElementById('post-title').value.trim();
  const category = document.getElementById('post-category').value;
  const price = document.getElementById('post-price').value;
  const desc = document.getElementById('post-desc').value.trim();
  const location = document.getElementById('post-location').value.trim();
  const phone = document.getElementById('post-phone').value.trim();

  if (!title || !category || !price || !desc || !location || !phone) {
    toast('⚠️ Please fill all required fields!'); return;
  }

  const id = Date.now();
  const listing = {
    id, title, category,
    price: parseFloat(price),
    condition: document.getElementById('post-condition').value,
    desc,
    location,
    phone,
    seller: document.getElementById('post-seller').value.trim() || 'Anonymous',
    emoji: document.getElementById('post-emoji').value || '📦',
    time: Date.now(),
    featured: false
  };

  listings.unshift(listing);
  myListingIds.unshift(id);
  save();

  closePostModal();
  clearPostForm();
  toast('🎉 Your ad is live!');
  showView('home');
}

function clearPostForm() {
  ['post-title','post-price','post-desc','post-location','post-phone','post-seller'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('post-emoji').value = '📦';
  document.getElementById('post-category').value = '';
}

// ===== RENDER LISTINGS =====
function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  return `${d}d ago`;
}

function formatPrice(p) {
  return p.toLocaleString('en-ET');
}

function getFiltered() {
  return listings.filter(l => {
    const matchCat = currentCategory === 'All' || l.category === currentCategory;
    const matchSearch = !currentSearch ||
      l.title.toLowerCase().includes(currentSearch.toLowerCase()) ||
      l.desc.toLowerCase().includes(currentSearch.toLowerCase()) ||
      l.location.toLowerCase().includes(currentSearch.toLowerCase());
    return matchCat && matchSearch;
  });
}

function createCard(l, showActions = false) {
  const isMine = myListingIds.includes(l.id);
  const div = document.createElement('div');
  div.className = 'listing-card';
  div.innerHTML = `
    <div class="card-img">
      ${l.emoji}
      <span class="card-badge">${l.condition}</span>
      ${l.featured ? '<span class="card-featured">⭐ Featured</span>' : ''}
    </div>
    <div class="card-body">
      <div class="card-title">${l.title}</div>
      <div class="card-price"><span class="currency">ETB </span>${formatPrice(l.price)}</div>
      <div class="card-meta">
        <span class="card-location">${l.location}</span>
        <span>•</span>
        <span class="card-time">${timeAgo(l.time)}</span>
      </div>
    </div>
    ${showActions ? `
    <div class="my-card-actions">
      <button class="btn-edit" onclick="event.stopPropagation(); toast('Edit feature coming soon!')">✏️ Edit</button>
      <button class="btn-delete" onclick="event.stopPropagation(); deleteListing(${l.id})">🗑️ Delete</button>
    </div>` : ''}
  `;
  if (!showActions) div.addEventListener('click', () => showDetail(l.id));
  return div;
}

function renderListings() {
  const grid = document.getElementById('listings-grid');
  const noMsg = document.getElementById('no-listings');
  const data = getFiltered();
  document.getElementById('listings-count').textContent = `${data.length} ads`;
  grid.innerHTML = '';
  if (data.length === 0) { noMsg.style.display = 'block'; return; }
  noMsg.style.display = 'none';
  data.forEach(l => grid.appendChild(createCard(l)));
}

function renderMyListings() {
  const grid = document.getElementById('my-listings-grid');
  const noMsg = document.getElementById('no-my-listings');
  const mine = listings.filter(l => myListingIds.includes(l.id));
  grid.innerHTML = '';
  if (mine.length === 0) { noMsg.style.display = 'block'; return; }
  noMsg.style.display = 'none';
  mine.forEach(l => grid.appendChild(createCard(l, true)));
}

// ===== CATEGORY FILTER =====
function filterCategory(cat) {
  currentCategory = cat;
  document.querySelectorAll('.cat-btn').forEach(b => {
    b.classList.toggle('active', b.textContent.includes(cat) || (cat === 'All' && b.textContent.trim() === 'All'));
  });
  document.getElementById('listings-title').textContent =
    cat === 'All' ? 'Latest Listings' : `${cat} Listings`;
  renderListings();
}

// ===== SEARCH =====
function handleSearch(q) {
  currentSearch = q.trim();
  if (!currentSearch) {
    showView('home');
    return;
  }
  const results = listings.filter(l =>
    l.title.toLowerCase().includes(currentSearch.toLowerCase()) ||
    l.desc.toLowerCase().includes(currentSearch.toLowerCase()) ||
    l.location.toLowerCase().includes(currentSearch.toLowerCase()) ||
    l.category.toLowerCase().includes(currentSearch.toLowerCase())
  );
  document.getElementById('search-title').textContent = `Results for "${currentSearch}" (${results.length})`;
  const grid = document.getElementById('search-grid');
  const noMsg = document.getElementById('no-search');
  grid.innerHTML = '';
  if (results.length === 0) { noMsg.style.display = 'block'; }
  else { noMsg.style.display = 'none'; results.forEach(l => grid.appendChild(createCard(l))); }
  showView('search');
}

// ===== DETAIL VIEW =====
function showDetail(id) {
  const l = listings.find(x => x.id === id);
  if (!l) return;
  const content = document.getElementById('detail-content');
  const isMine = myListingIds.includes(l.id);
  content.innerHTML = `
    <div class="detail-layout">
      <div>
        <div class="detail-img">${l.emoji}</div>
        <div class="detail-info">
          <div class="detail-title">${l.title}</div>
          <div class="detail-price">ETB ${formatPrice(l.price)}</div>
          <div class="detail-tags">
            <span class="detail-tag">📦 ${l.category}</span>
            <span class="detail-tag">✅ ${l.condition}</span>
            <span class="detail-tag">📍 ${l.location}</span>
            <span class="detail-tag">🕐 ${timeAgo(l.time)}</span>
          </div>
          <div class="detail-desc">${l.desc}</div>
        </div>
      </div>
      <div>
        <div class="seller-card">
          <h3>Seller Info</h3>
          <div class="seller-avatar">${l.seller[0].toUpperCase()}</div>
          <div class="seller-name">${l.seller}</div>
          <div class="seller-loc">📍 ${l.location}</div>
          <div class="contact-btns">
            <button class="btn-contact-call" onclick="showContact(${id})">📞 Show Phone Number</button>
            <button class="btn-contact-chat" onclick="toast('💬 Chat feature coming soon!')">💬 Send Message</button>
          </div>
          <div class="safety-tip">⚠️ <strong>Safety tip:</strong> Always meet in a public place and inspect the item before paying.</div>
        </div>
      </div>
    </div>
  `;
  showView('detail');
}

// ===== CONTACT MODAL =====
function showContact(id) {
  const l = listings.find(x => x.id === id);
  if (!l) return;
  document.getElementById('contact-info').innerHTML = `
    <p>Contact seller: <strong>${l.seller}</strong></p>
    <div class="big-phone">${l.phone}</div>
    <p>📍 Located in ${l.location}</p>
    <p style="margin-top:.75rem; color:#e87a7a">⚠️ Never send money before seeing the item in person.</p>
  `;
  document.getElementById('contact-modal').classList.add('open');
}
function closeContactModal() {
  document.getElementById('contact-modal').classList.remove('open');
}
document.getElementById('contact-modal').addEventListener('click', e => {
  if (e.target === e.currentTarget) closeContactModal();
});

// ===== DELETE =====
function deleteListing(id) {
  listings = listings.filter(l => l.id !== id);
  myListingIds = myListingIds.filter(x => x !== id);
  save();
  renderMyListings();
  toast('🗑️ Listing removed');
}

// ===== SEED DEMO DATA =====
function seedDemo() {
  if (listings.length > 0) return;
  const demo = [
    { id: 1001, title: 'Samsung Galaxy S23 Ultra', category: 'Electronics', price: 95000, condition: 'Like New', desc: 'Barely used Samsung Galaxy S23 Ultra, 256GB, comes with original box and charger. No scratches.', location: 'Bole, Addis Ababa', phone: '0911234567', seller: 'Yonas T.', emoji: '📱', time: Date.now() - 3600000, featured: true },
    { id: 1002, title: 'Toyota Corolla 2019', category: 'Vehicles', price: 2200000, condition: 'Good', desc: '2019 Toyota Corolla, automatic transmission, 60,000km, well maintained, one owner.', location: 'Kazanchis, Addis Ababa', phone: '0922345678', seller: 'Dawit M.', emoji: '🚗', time: Date.now() - 7200000, featured: true },
    { id: 1003, title: '2 Bedroom Apartment for Rent', category: 'Property', price: 18000, condition: 'New', desc: 'Modern 2-bedroom apartment in the heart of Bole. Includes parking, 24hr security, backup generator.', location: 'Bole, Addis Ababa', phone: '0933456789', seller: 'Solomon R.', emoji: '🏠', time: Date.now() - 10800000, featured: false },
    { id: 1004, title: 'MacBook Pro M2 13"', category: 'Electronics', price: 180000, condition: 'Like New', desc: 'MacBook Pro M2 chip, 16GB RAM, 512GB SSD. Excellent condition, used for 6 months only.', location: 'Gerji, Addis Ababa', phone: '0944567890', seller: 'Hana B.', emoji: '💻', time: Date.now() - 86400000, featured: false },
    { id: 1005, title: 'Honda CBR 150R Motorcycle', category: 'Vehicles', price: 350000, condition: 'Good', desc: 'Honda CBR 150R, 2021 model, 25,000km, red color, all documents ready. Selling due to relocation.', location: 'Piazza, Addis Ababa', phone: '0955678901', seller: 'Biruk A.', emoji: '🏍️', time: Date.now() - 172800000, featured: false },
    { id: 1006, title: 'Sofa Set — 7 Seater', category: 'Furniture', price: 45000, condition: 'Good', desc: '7-seater L-shaped sofa in excellent condition. Lightly used, no stains. Moving to smaller space.', location: 'CMC, Addis Ababa', phone: '0966789012', seller: 'Meron K.', emoji: '🛋️', time: Date.now() - 259200000, featured: false },
    { id: 1007, title: 'Nike Air Force 1 Size 42', category: 'Fashion', price: 4500, condition: 'New', desc: 'Brand new Nike Air Force 1, white, size 42. Bought from Dubai, wrong size. Original box included.', location: 'Mexico, Addis Ababa', phone: '0977890123', seller: 'Abel G.', emoji: '👟', time: Date.now() - 345600000, featured: false },
    { id: 1008, title: 'Web Developer Needed', category: 'Jobs', price: 25000, condition: 'New', desc: 'We are looking for a junior web developer with React and Node.js experience. Monthly salary 25,000 ETB. Full-time position.', location: 'Bole, Addis Ababa', phone: '0988901234', seller: 'TechCo Ethiopia', emoji: '💼', time: Date.now() - 432000000, featured: false },
  ];
  listings = demo;
  save();
}

// ===== INIT =====
seedDemo();
renderListings();
