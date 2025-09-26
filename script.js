const API_BASE = '/api';
let products = [];
let cart = {};

async function loadProducts(){
  const res = await fetch(API_BASE + '/products');
  products = await res.json();
  renderProducts(products);
}

function renderProducts(list){
  const grid = document.getElementById('product-grid');
  grid.innerHTML = '';
  list.forEach(p=>{
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
      <img src="${p.image || 'https://picsum.photos/400/300?coffee'}" alt="${p.name}">
      <h4>${p.name}</h4>
      <div class="product-meta"><span>${p.weight}g</span><span class="price">Rp ${p.price.toLocaleString()}</span></div>
      <div class="product-actions">
        <button class="btn-primary add-btn" data-id="${p.id}">Tambah ke Keranjang</button>
        <button class="btn-secondary qv-btn" data-id="${p.id}">Quick View</button>
      </div>
    `;
    grid.appendChild(card);
  });
  document.querySelectorAll('.add-btn').forEach(b=>b.addEventListener('click',addToCart));
  document.querySelectorAll('.qv-btn').forEach(b=>b.addEventListener('click',openQuickView));
}

function addToCart(e){
  const id = e.target.dataset.id;
  fetch(API_BASE + '/cart',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,qty:1})
  }).then(r=>r.json()).then(updateCartUI);
}

function updateCartUI(data){
  cart = data;
  const count = Object.values(cart).reduce((s,i)=>s+i.qty,0);
  document.getElementById('cart-count').innerText = count;
  const itemsDiv = document.getElementById('cart-items');
  itemsDiv.innerHTML = '';
  let total = 0;
  for(const id in cart){
    const it = cart[id];
    total += it.qty * it.price;
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.innerHTML = `<div style="flex:1"><strong>${it.name}</strong><div>${it.qty} x Rp ${it.price.toLocaleString()}</div></div>
      <div><button data-id="${id}" class="remove-item">-</button></div>`;
    itemsDiv.appendChild(el);
  }
  document.getElementById('cart-total').innerText = 'Rp ' + total.toLocaleString();
  document.querySelectorAll('.remove-item').forEach(b=>b.addEventListener('click',removeCartItem));
}

function removeCartItem(e){
  const id = e.target.dataset.id;
  fetch(API_BASE + '/cart',{
    method:'DELETE',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id})
  }).then(r=>r.json()).then(updateCartUI);
}

function openQuickView(e){
  const id = e.target.dataset.id;
  const p = products.find(x=>x.id==id);
  const container = document.getElementById('qv-content');
  container.innerHTML = `<h3>${p.name}</h3><p>${p.description}</p><p>Rasa: ${p.taste}</p><p>Asal: ${p.origin}</p><button class="btn-primary" data-id="${p.id}" id="qv-add">Tambah</button>`;
  document.getElementById('quickview').setAttribute('aria-hidden','false');
  document.getElementById('qv-close').onclick = ()=>document.getElementById('quickview').setAttribute('aria-hidden','true');
  document.getElementById('qv-add').onclick = ()=>{document.querySelector(`.add-btn[data-id="${p.id}"]`).click();document.getElementById('quickview').setAttribute('aria-hidden','true')};
}

// Cart panel toggle
document.getElementById('cart-toggle').addEventListener('click',()=>{document.getElementById('cart-panel').setAttribute('aria-hidden','false')});
document.getElementById('cart-close').addEventListener('click',()=>{document.getElementById('cart-panel').setAttribute('aria-hidden','true')});

// Checkout flow
document.getElementById('checkout-btn').addEventListener('click',()=>{document.getElementById('checkout-modal').setAttribute('aria-hidden','false')});
document.getElementById('checkout-close').addEventListener('click',()=>{document.getElementById('checkout-modal').setAttribute('aria-hidden','true')});

document.getElementById('checkout-form').addEventListener('submit',async (ev)=>{
  ev.preventDefault();
  const form = new FormData(ev.target);
  const payload = {name:form.get('name'),address:form.get('address'),payment:form.get('payment')};
  const res = await fetch(API_BASE + '/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
  if(res.ok){
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href=url; a.download='invoice.pdf'; a.click();
    alert('Checkout berhasil. Invoice terunduh.');
    document.getElementById('checkout-modal').setAttribute('aria-hidden','true');
    fetch(API_BASE + '/cart/clear',{method:'POST'}).then(r=>r.json()).then(updateCartUI);
  }
});

// Search and filters
document.getElementById('search').addEventListener('input',e=>{
  const q = e.target.value.toLowerCase();
  renderProducts(products.filter(p=>p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)));
});

document.querySelectorAll('input[name="jenis"]').forEach(r=>r.addEventListener('change',()=>{
  applyFilters();
}));
document.getElementById('roast-filter').addEventListener('change',applyFilters);

function applyFilters(){
  const jenis = document.querySelector('input[name="jenis"]:checked').value;
  const roast = document.getElementById('roast-filter').value;
  let res = products.slice();
  if(jenis!=='all') res = res.filter(p=>p.type===jenis);
  if(roast!=='all') res = res.filter(p=>p.roast===roast);
  renderProducts(res);
}

// Load cart initial
async function loadCart(){
  const res = await fetch(API_BASE + '/cart');
  const data = await res.json();
  updateCartUI(data);
}

// Testimonial slider simple
let tIndex=0;function slideTesti(){const slides=document.querySelectorAll('#testimonial-slider .slide');slides.forEach(s=>s.classList.remove('active'));slides[tIndex].classList.add('active');tIndex=(tIndex+1)%slides.length}
setInterval(slideTesti,4000);window.onload=()=>{loadProducts();loadCart();slideTesti()};
