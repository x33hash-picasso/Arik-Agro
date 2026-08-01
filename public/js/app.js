document.addEventListener('DOMContentLoaded', () => {
  // Mobile nav toggle
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  
  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', () => {
      mobileNav.classList.toggle('active');
    });
    
    // Close mobile nav when clicking a link
    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        mobileNav.classList.remove('active');
      });
    });
  }

  // Quote Modal control
  const quoteModal = document.getElementById('quote-modal');
  const closeQuoteBtn = document.getElementById('close-quote-modal');
  const quoteProductInput = document.getElementById('quote-product');
  const triggerQuoteBtns = document.querySelectorAll('.trigger-quote-modal');

  function openQuoteModal(productName = '') {
    if (quoteModal) {
      if (quoteProductInput) {
        quoteProductInput.value = productName;
      }
      quoteModal.classList.add('active');
    }
  }

  function closeQuoteModal() {
    if (quoteModal) {
      quoteModal.classList.remove('active');
      document.getElementById('quote-modal-form').reset();
      const resp = document.getElementById('modal-form-response');
      if (resp) resp.style.display = 'none';
    }
  }

  // Bind quote trigger buttons
  document.body.addEventListener('click', (e) => {
    if (e.target.closest('.trigger-quote-modal')) {
      const btn = e.target.closest('.trigger-quote-modal');
      const prodName = btn.getAttribute('data-product-name') || '';
      openQuoteModal(prodName);
    }
  });

  if (closeQuoteBtn) {
    closeQuoteBtn.addEventListener('click', closeQuoteModal);
  }

  // Product Details Modal control
  const detailModal = document.getElementById('product-detail-modal');
  const closeDetailBtn = document.getElementById('close-detail-modal');
  const detailCloseBtn2 = document.getElementById('detail-modal-close-btn');
  const detailQuoteBtn = document.getElementById('detail-modal-quote-btn');

  function closeDetailModal() {
    if (detailModal) {
      detailModal.classList.remove('active');
    }
  }

  if (closeDetailBtn) closeDetailBtn.addEventListener('click', closeDetailModal);
  if (detailCloseBtn2) detailCloseBtn2.addEventListener('click', closeDetailModal);
  
  if (detailQuoteBtn) {
    detailQuoteBtn.addEventListener('click', () => {
      const productName = detailQuoteBtn.getAttribute('data-product-name') || '';
      closeDetailModal();
      openQuoteModal(productName);
    });
  }

  // Fetch & Render Slider Content
  let currentSlide = 0;
  let slidesData = [];
  let slideInterval;

  async function initSlider() {
    const wrapper = document.getElementById('slider-wrapper');
    const dotsContainer = document.getElementById('slider-dots');
    if (!wrapper || !dotsContainer) return;

    try {
      const response = await fetch('/api/slider');
      slidesData = await response.json();

      if (slidesData.length === 0) {
        wrapper.innerHTML = `
          <div class="slide active">
            <div class="slide-image-overlay"></div>
            <div class="slide-content">
              <span class="slide-badge">ARIK AGRO PVT. LTD.</span>
              <h1 class="slide-title">Naturally Preserved. Globally Delivered.</h1>
              <p class="slide-subtitle">Premium dehydrated vegetable and fruit ingredients.</p>
              <div class="slide-actions">
                <button class="btn btn-gold trigger-quote-modal">Request a Quote</button>
              </div>
            </div>
          </div>
        `;
        return;
      }

      wrapper.innerHTML = '';
      dotsContainer.innerHTML = '';

      slidesData.forEach((slide, index) => {
        // Create slide element
        const slideEl = document.createElement('div');
        slideEl.className = `slide ${index === 0 ? 'active' : ''}`;
        slideEl.innerHTML = `
          <div class="slide-image-overlay"></div>
          <img class="slide-bg-img" src="${slide.image_path}" alt="${slide.title}">
          <div class="slide-content">
            <span class="slide-badge">${slide.badge || 'PURENUTRILOCK™ TECHNOLOGY'}</span>
            <h1 class="slide-title">${slide.title}</h1>
            <p class="slide-subtitle">${slide.subtitle}</p>
            <div class="slide-actions">
              ${slide.button_text_1 ? `<a href="${slide.button_link_1}" class="btn btn-gold">${slide.button_text_1}</a>` : ''}
              ${slide.button_text_2 ? `<a href="${slide.button_link_2}" class="btn btn-outline">${slide.button_text_2}</a>` : ''}
            </div>
          </div>
        `;
        wrapper.appendChild(slideEl);

        // Create dot indicator
        const dot = document.createElement('div');
        dot.className = `slider-dot ${index === 0 ? 'active' : ''}`;
        dot.addEventListener('click', () => showSlide(index));
        dotsContainer.appendChild(dot);
      });

      startSlideShow();

    } catch (err) {
      console.error('Error fetching slides:', err);
    }
  }

  function showSlide(index) {
    const slides = document.querySelectorAll('.slide');
    const dots = document.querySelectorAll('.slider-dot');
    if (slides.length === 0) return;

    slides[currentSlide].classList.remove('active');
    dots[currentSlide].classList.remove('active');

    currentSlide = (index + slides.length) % slides.length;

    slides[currentSlide].classList.add('active');
    dots[currentSlide].classList.add('active');
  }

  function startSlideShow() {
    clearInterval(slideInterval);
    slideInterval = setInterval(() => {
      showSlide(currentSlide + 1);
    }, 6000);
  }

  // Slider buttons
  const prevBtn = document.querySelector('.slider-btn-prev');
  const nextBtn = document.querySelector('.slider-btn-next');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      showSlide(currentSlide - 1);
      startSlideShow();
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      showSlide(currentSlide + 1);
      startSlideShow();
    });
  }

  // Helper functions for safe DOM updates
  function safeSetText(id, text) {
    const el = document.getElementById(id);
    if (el && text !== undefined && text !== null) el.innerText = text;
  }

  function safeSetSrc(id, src) {
    const el = document.getElementById(id);
    if (el && src !== undefined && src !== null) {
      el.src = src.includes('?') ? src : `${src}?v=${Date.now()}`;
    }
  }

  // Fetch & Render About Content
  async function initAbout() {
    try {
      const response = await fetch(`/api/about?t=${Date.now()}`);
      const data = await response.json();

      safeSetText('about-title-display', data.about_title);
      safeSetText('about-subtitle-display', data.about_subtitle);
      safeSetText('about-text1-display', data.about_text_1);
      safeSetText('about-text2-display', data.about_text_2);

      safeSetText('stat-exp-num', data.stat_exp_num);
      safeSetText('stat-exp-lbl', data.stat_exp_label);
      safeSetText('stat-countries-num', data.stat_countries_num);
      safeSetText('stat-countries-lbl', data.stat_countries_label);
      safeSetText('stat-products-num', data.stat_products_num);
      safeSetText('stat-products-lbl', data.stat_products_label);
      safeSetText('stat-clients-num', data.stat_clients_num);
      safeSetText('stat-clients-lbl', data.stat_clients_label);

      // Populate Contact details
      if (data.contact_phone) {
        safeSetText('top-phone-display', data.contact_phone);
        safeSetText('foot-phone-display', data.contact_phone);
        const topPhoneLink = document.getElementById('top-phone-link');
        if (topPhoneLink) topPhoneLink.href = `tel:${data.contact_phone.replace(/\s+/g, '')}`;
      }

      if (data.contact_email) {
        safeSetText('top-email-display', data.contact_email);
        const topEmailLink = document.getElementById('top-email-link');
        if (topEmailLink) topEmailLink.href = `mailto:${data.contact_email}`;
      }

      safeSetText('foot-address-display', data.contact_address);

      if (data.contact_whatsapp) {
        const topWaLink = document.getElementById('top-wa-link');
        if (topWaLink) topWaLink.href = `https://wa.me/${data.contact_whatsapp.replace(/\+/g, '').replace(/\s+/g, '')}`;
      }

      if (data.contact_facebook) {
        const topFb = document.getElementById('top-fb-link');
        const footFb = document.getElementById('foot-fb-link');
        if (topFb) topFb.href = data.contact_facebook;
        if (footFb) footFb.href = data.contact_facebook;
      }

      if (data.contact_linkedin) {
        const topIn = document.getElementById('top-in-link');
        const footIn = document.getElementById('foot-in-link');
        if (topIn) topIn.href = data.contact_linkedin;
        if (footIn) footIn.href = data.contact_linkedin;
      }

      if (data.contact_instagram) {
        const topIg = document.getElementById('top-ig-link');
        const footIg = document.getElementById('foot-ig-link');
        if (topIg) topIg.href = data.contact_instagram;
        if (footIg) footIg.href = data.contact_instagram;
      }

      if (data.contact_youtube) {
        const topYt = document.getElementById('top-yt-link');
        if (topYt) topYt.href = data.contact_youtube;
      }

      // Populate slider & about images dynamically
      if (data.about_image_1) safeSetSrc('about-slide-img-1', data.about_image_1);
      if (data.about_image_2) safeSetSrc('about-slide-img-2', data.about_image_2);

      // Populate site logo dynamically across headers, footers, and diagrams
      if (data.site_logo) {
        safeSetSrc('header-logo', data.site_logo);
        safeSetSrc('footer-logo', data.site_logo);
        safeSetSrc('about-logo', data.site_logo);
      }

      // Populate Purenutrilock Technology section
      safeSetText('pnl-disp-title', data.purenutrilock_title);
      safeSetText('pnl-disp-subtitle', data.purenutrilock_subtitle);
      safeSetText('pnl-disp-desc', data.purenutrilock_desc);
      safeSetSrc('purenutrilock-img-display', data.purenutrilock_image);

      safeSetText('pnl-disp-f1-title', data.purenutrilock_feat1_title);
      safeSetText('pnl-disp-f1-desc', data.purenutrilock_feat1_desc);
      safeSetText('pnl-disp-f2-title', data.purenutrilock_feat2_title);
      safeSetText('pnl-disp-f2-desc', data.purenutrilock_feat2_desc);
      safeSetText('pnl-disp-f3-title', data.purenutrilock_feat3_title);
      safeSetText('pnl-disp-f3-desc', data.purenutrilock_feat3_desc);
      safeSetText('pnl-disp-f4-title', data.purenutrilock_feat4_title);
      safeSetText('pnl-disp-f4-desc', data.purenutrilock_feat4_desc);

      // Populate Homepage Badges Bar
      for (let i = 1; i <= 6; i++) {
        safeSetText(`badge-${i}-display`, data[`badge_${i}_text`]);

        const imgEl = document.getElementById(`badge-${i}-img-display`);
        const boxEl = document.getElementById(`badge-icon-${i}-box`);
        if (imgEl && data[`badge_image_${i}`]) {
          imgEl.src = `${data[`badge_image_${i}`]}?v=${Date.now()}`;
          imgEl.style.display = 'inline-block';
          if (boxEl) {
            const svgEl = boxEl.querySelector('.badge-default-svg');
            if (svgEl) svgEl.style.display = 'none';
          }
        }
      }

    } catch (err) {
      console.error('Error fetching about/contact data:', err);
    }
  }

  // Fetch & Render Categories and Products
  let allProducts = [];
  async function initProducts() {
    const tabsContainer = document.getElementById('product-tabs-container');
    if (!tabsContainer) return;

    try {
      // 1. Fetch categories
      const catRes = await fetch('/api/categories');
      const categories = await catRes.json();

      // Render category filter tabs
      categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'product-tab';
        btn.innerText = cat.name;
        btn.setAttribute('data-category', cat.slug);
        btn.addEventListener('click', () => filterCategory(cat.slug, btn));
        tabsContainer.appendChild(btn);
      });

      // Bind the 'All Products' tab
      const allTabBtn = tabsContainer.querySelector('[data-category="all"]');
      if (allTabBtn) {
        allTabBtn.addEventListener('click', () => filterCategory('all', allTabBtn));
      }

      // 2. Fetch products
      const prodRes = await fetch('/api/products');
      allProducts = await prodRes.json();
      renderProductsGrid(allProducts);

    } catch (err) {
      console.error('Error fetching products:', err);
    }
  }

  function renderProductsGrid(products) {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    if (products.length === 0) {
      grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;">No products found in this category.</div>';
      return;
    }

    grid.innerHTML = '';
    products.forEach(prod => {
      // Split images list
      const imagesList = prod.images ? prod.images.split(',') : [];
      const primaryImage = imagesList[0] || '/uploads/onion.jpg';

      const card = document.createElement('div');
      card.className = 'product-card';
      card.innerHTML = `
        <div class="product-card-img-container">
          <img class="product-card-img" src="${primaryImage}" alt="${prod.title}">
          ${prod.is_featured ? `<span class="product-card-badge">Best Seller</span>` : ''}
        </div>
        <div class="product-card-content">
          <h3 class="product-card-title">${prod.title}</h3>
          <p class="product-card-desc">${prod.description}</p>
          <div class="product-card-meta">
            <a href="#" class="product-card-detail-btn" data-product-id="${prod.id}">
              <span>View Details</span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
            </a>
            <button class="product-card-quote-btn trigger-quote-modal" data-product-name="${prod.title}">Get Quote</button>
          </div>
        </div>
      `;
      grid.appendChild(card);
    });

    // Bind Details click events
    grid.querySelectorAll('.product-card-detail-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const prodId = btn.getAttribute('data-product-id');
        showProductDetails(prodId);
      });
    });
  }

  function filterCategory(categorySlug, activeBtn) {
    // Set active tab class
    document.querySelectorAll('.product-tab').forEach(btn => btn.classList.remove('active'));
    activeBtn.classList.add('active');

    if (categorySlug === 'all') {
      renderProductsGrid(allProducts);
    } else {
      const filtered = allProducts.filter(p => p.category_slug === categorySlug);
      renderProductsGrid(filtered);
    }
  }

  async function showProductDetails(id) {
    try {
      const response = await fetch(`/api/products/${id}`);
      if (!response.ok) return;

      const product = await response.json();
      
      const titleEl = document.getElementById('detail-modal-title');
      const imgEl = document.getElementById('detail-modal-image');
      const descEl = document.getElementById('detail-modal-desc');
      const specsTable = document.getElementById('detail-modal-specs');
      
      if (titleEl) titleEl.innerText = product.title;
      if (imgEl) {
        const list = product.images ? product.images.split(',') : [];
        imgEl.src = list[0] || '/uploads/onion.jpg';
        imgEl.alt = product.title;
      }
      if (descEl) descEl.innerText = product.description;

      // Handle specifications JSON string
      if (specsTable) {
        specsTable.innerHTML = '';
        let specsObj = {};
        try {
          specsObj = typeof product.specifications === 'string' ? JSON.parse(product.specifications) : product.specifications;
        } catch (e) {
          specsObj = { 'Specifications': product.specifications };
        }

        if (Object.keys(specsObj).length === 0) {
          specsTable.innerHTML = '<tr><td colspan="2">Standard pharmaceutical and food grade specs apply. Contact for documentation.</td></tr>';
        } else {
          for (const [key, value] of Object.entries(specsObj)) {
            const row = document.createElement('tr');
            row.innerHTML = `
              <th>${key}</th>
              <td>${value}</td>
            `;
            specsTable.appendChild(row);
          }
        }
      }

      if (detailQuoteBtn) {
        detailQuoteBtn.setAttribute('data-product-name', product.title);
      }

      if (detailModal) detailModal.classList.add('active');

    } catch (err) {
      console.error('Error fetching product details:', err);
    }
  }

  // Fetch & Render Process Timeline Steps
  async function initProcessSteps() {
    const container = document.getElementById('process-steps-container');
    if (!container) return;

    try {
      const response = await fetch('/api/process-steps');
      const steps = await response.json();

      container.innerHTML = '';
      steps.forEach(step => {
        // Icon mapping helper
        let iconMarkup = '';
        switch(step.icon) {
          case 'farm':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
            break;
          case 'washing':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>';
            break;
          case 'sorting':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>';
            break;
          case 'cutting':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.12 14.12L21 21M9.88 9.88L3 3m7 11L3 21m11-11L21 3"/></svg>';
            break;
          case 'drying':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>';
            break;
          case 'grinding':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><circle cx="12" cy="12" r="3"/></svg>';
            break;
          case 'testing':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>';
            break;
          case 'packaging':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/></svg>';
            break;
          case 'shipping':
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>';
            break;
          default:
            iconMarkup = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>';
        }

        const numPadded = String(step.step_number).padStart(2, '0');

        const stepEl = document.createElement('div');
        stepEl.className = 'process-step';
        stepEl.innerHTML = `
          <div class="process-step-num">${numPadded}</div>
          <div class="process-step-content">
            <h3 class="process-step-title">${step.title}</h3>
            <p class="process-step-desc">${step.description}</p>
          </div>
        `;
        container.appendChild(stepEl);
      });
    } catch (err) {
      console.error('Error fetching process steps:', err);
    }
  }

  // Fetch & Render Certifications
  async function initCertifications() {
    const container = document.getElementById('certifications-container');
    if (!container) return;

    try {
      const response = await fetch('/api/certifications');
      const certs = await response.json();

      container.innerHTML = '';
      certs.forEach(cert => {
        const item = document.createElement('div');
        item.className = 'cert-item';
        item.innerHTML = `
          <div class="cert-logo-container">
            <img src="${cert.logo_path}" alt="${cert.name} Certification logo">
          </div>
          <span class="cert-name">${cert.name}</span>
        `;
        container.appendChild(item);
      });
    } catch (err) {
      console.error('Error fetching certifications:', err);
    }
  }

  // Form Submissions (General Contact Direct Form)
  const contactForm = document.getElementById('contact-form-direct');
  const directResponse = document.getElementById('direct-form-response');

  if (contactForm && directResponse) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(contactForm);
      const data = Object.fromEntries(formData.entries());
      data.type = 'contact';

      try {
        directResponse.className = 'form-response';
        directResponse.innerText = 'Submitting your message...';
        directResponse.style.display = 'block';

        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });
        
        const result = await res.json();
        
        if (res.ok) {
          directResponse.className = 'form-response success';
          directResponse.innerText = result.message || 'Thank you! Your message was sent successfully.';
          contactForm.reset();
        } else {
          directResponse.className = 'form-response error';
          directResponse.innerText = result.error || 'Failed to submit inquiry.';
        }
      } catch (err) {
        directResponse.className = 'form-response error';
        directResponse.innerText = 'Server error. Please try again later.';
      }
    });
  }

  // Form Submissions (Modal Quote Request Form)
  const modalForm = document.getElementById('quote-modal-form');
  const modalResponse = document.getElementById('modal-form-response');

  if (modalForm && modalResponse) {
    modalForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(modalForm);
      const data = Object.fromEntries(formData.entries());
      data.type = 'quote';

      try {
        modalResponse.className = 'form-response';
        modalResponse.innerText = 'Sending quote request...';
        modalResponse.style.display = 'block';

        const res = await fetch('/api/inquiries', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });

        const result = await res.json();

        if (res.ok) {
          modalResponse.className = 'form-response success';
          modalResponse.innerText = result.message || 'Quote request sent successfully! We will contact you soon.';
          setTimeout(() => {
            closeQuoteModal();
          }, 2000);
        } else {
          modalResponse.className = 'form-response error';
          modalResponse.innerText = result.error || 'Failed to send quote request.';
        }
      } catch (err) {
        modalResponse.className = 'form-response error';
        modalResponse.innerText = 'Connection error. Please try again later.';
      }
    });
  }

  // Newsletter Subscription Form
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      alert('Thank you for subscribing to the ARIK AGRO newsletter!');
      newsletterForm.reset();
    });
  }

  // About Us Image Slider
  function initAboutSlider() {
    const aboutSlides = document.getElementById('about-slides');
    const aboutDots = document.querySelectorAll('.about-slider-dot');
    const aboutPrev = document.querySelector('.about-slider-prev');
    const aboutNext = document.querySelector('.about-slider-next');
    
    if (aboutSlides && aboutDots.length > 0) {
      let currentIndex = 0;
      const totalSlides = 2;
      let aboutInterval;
      
      function updateAboutSlider(index) {
        currentIndex = (index + totalSlides) % totalSlides;
        aboutSlides.style.transform = `translateX(-${currentIndex * 50}%)`;
        
        aboutDots.forEach((dot, idx) => {
          if (idx === currentIndex) {
            dot.classList.add('active');
          } else {
            dot.classList.remove('active');
          }
        });
      }
      
      function startAboutAutoplay() {
        clearInterval(aboutInterval);
        aboutInterval = setInterval(() => {
          updateAboutSlider(currentIndex + 1);
        }, 5000);
      }
      
      if (aboutPrev) {
        aboutPrev.addEventListener('click', () => {
          updateAboutSlider(currentIndex - 1);
          startAboutAutoplay();
        });
      }
      
      if (aboutNext) {
        aboutNext.addEventListener('click', () => {
          updateAboutSlider(currentIndex + 1);
          startAboutAutoplay();
        });
      }
      
      aboutDots.forEach(dot => {
        dot.addEventListener('click', () => {
          const index = parseInt(dot.getAttribute('data-index'), 10);
          updateAboutSlider(index);
          startAboutAutoplay();
        });
      });
      
      startAboutAutoplay();
    }
  }

  // Single Page View Tab Switcher (Hides other sections on select)
  function initTabSwitcher() {
    const tabs = {
      'home': [
        document.getElementById('home'),
        document.querySelector('.badge-bar')
      ],
      'about': [
        document.getElementById('about')
      ],
      'products': [
        document.getElementById('products')
      ],
      'purenutrilock': [
        document.getElementById('purenutrilock')
      ],
      'quality': [
        document.getElementById('quality')
      ],
      'export': [
        document.getElementById('export')
      ],
      'contact': [
        document.getElementById('contact')
      ]
    };

    function showTab(tabId) {
      if (!tabs[tabId]) return;

      if (tabId === 'home') {
        // Show all sections when on Home page (normal scrolling view)
        Object.keys(tabs).forEach(id => {
          tabs[id].forEach(el => {
            if (el) el.classList.remove('tab-hidden');
          });
        });
      } else {
        // Hide all sections
        Object.keys(tabs).forEach(id => {
          tabs[id].forEach(el => {
            if (el) el.classList.add('tab-hidden');
          });
        });

        // Show only the selected tab elements
        tabs[tabId].forEach(el => {
          if (el) el.classList.remove('tab-hidden');
        });
      }

      // Update active links styling in headers and drawers
      const navLinks = document.querySelectorAll('.nav-link, .mobile-nav-link');
      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === `#${tabId}`) {
          link.classList.add('active');
        } else {
          link.classList.remove('active');
        }
      });

      // Instantly scroll back to the top of the viewport
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Intercept all in-page links starting with '#'
    document.body.addEventListener('click', (e) => {
      const link = e.target.closest('a');
      if (!link) return;

      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        const tabId = href.substring(1);
        if (tabs[tabId]) {
          e.preventDefault();
          showTab(tabId);
          history.pushState(null, null, href);

          // Close mobile menu if active
          const drawer = document.getElementById('mobile-drawer');
          if (drawer && drawer.classList.contains('open')) {
            drawer.classList.remove('open');
          }
        }
      }
    });

    // Check url hash on direct entry
    const initialHash = window.location.hash.substring(1);
    if (initialHash && tabs[initialHash]) {
      showTab(initialHash);
    } else {
      showTab('home');
    }

    // Support browser back/forward history navigation
    window.addEventListener('popstate', () => {
      const hash = window.location.hash.substring(1);
      if (hash && tabs[hash]) {
        showTab(hash);
      } else {
        showTab('home');
      }
    });
  }

  // Initialize all sections
  initSlider();
  initAboutSlider();
  initAbout();
  initProducts();
  initProcessSteps();
  initCertifications();
  initTabSwitcher();
});
