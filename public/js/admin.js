document.addEventListener('DOMContentLoaded', () => {
  
  // -------------------------------------------------------------
  // Authentication & Security check
  // -------------------------------------------------------------
  async function checkAuthentication() {
    try {
      const res = await fetch('/api/auth/check');
      const data = await res.json();
      if (!data.loggedIn) {
        window.location.href = '/login';
      }
    } catch (e) {
      console.error("Auth check failed", e);
      window.location.href = '/login';
    }
  }
  checkAuthentication();

  // Logout control
  const logoutBtn = document.getElementById('logout-button');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/auth/logout', { method: 'POST' });
        if (res.ok) {
          window.location.href = '/login.html';
        }
      } catch (err) {
        showNotification('Failed to logout. Server error.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Sidebar Hamburg Menu & Panel Switcher
  // -------------------------------------------------------------
  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  if (hamburger && sidebar) {
    hamburger.addEventListener('click', () => {
      sidebar.classList.toggle('active');
    });
  }

  const menuItems = document.querySelectorAll('.menu-item');
  const contentPanes = document.querySelectorAll('.content-pane');

  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      // Toggle sidebar active item
      menuItems.forEach(mi => mi.classList.remove('active'));
      item.classList.add('active');

      // Toggle main panes
      const paneId = item.getAttribute('data-pane');
      contentPanes.forEach(pane => {
        pane.classList.remove('active');
        if (pane.id === paneId) {
          pane.classList.add('active');
        }
      });

      // Close sidebar drawer on mobile after click
      if (sidebar) sidebar.classList.remove('active');

      // Trigger section loaders
      loadPaneData(paneId);
    });
  });

  // Load appropriate panel lists
  function loadPaneData(paneId) {
    switch (paneId) {
      case 'pane-overview':
        initOverview();
        break;
      case 'pane-slider':
        loadSliders();
        break;
      case 'pane-about':
        loadAboutStats();
        break;
      case 'pane-purenutrilock':
        loadPurenutrilockData();
        break;
      case 'pane-badges':
        loadBadgesData();
        break;
      case 'pane-contacts':
        loadContactDetails();
        break;
      case 'pane-products':
        loadProducts();
        loadCategoriesSelect();
        break;
      case 'pane-process':
        loadProcessSteps();
        break;
      case 'pane-certs':
        loadCertifications();
        break;
      case 'pane-media':
        loadMediaLibrary();
        break;
      case 'pane-inquiries':
        loadInquiries();
        break;
    }
  }

  // Initial dashboard load
  loadPaneData('pane-overview');

  // -------------------------------------------------------------
  // Global Notification Alert Banner Helper
  // -------------------------------------------------------------
  function showNotification(msg, isError = false) {
    const successBanner = document.getElementById('global-alert-success');
    const errorBanner = document.getElementById('global-alert-error');

    if (isError) {
      errorBanner.innerText = msg;
      errorBanner.classList.add('alert-error');
      setTimeout(() => errorBanner.classList.remove('alert-error'), 4000);
    } else {
      successBanner.innerText = msg;
      successBanner.classList.add('alert-success');
      setTimeout(() => successBanner.classList.remove('alert-success'), 4000);
    }
  }

  // Close admin modals click handler
  document.body.addEventListener('click', (e) => {
    if (e.target.closest('.close-admin-modal')) {
      const modal = e.target.closest('.admin-modal');
      if (modal) modal.classList.remove('active');
    }
  });

  // Helper to serialize product specifications back into JSON string
  function validateJSON(str) {
    try {
      JSON.parse(str);
      return true;
    } catch (e) {
      return false;
    }
  }

  // -------------------------------------------------------------
  // Panel 1: Overview Dashboard
  // -------------------------------------------------------------
  async function initOverview() {
    try {
      // Load products count
      const pRes = await fetch('/api/products');
      const products = await pRes.json();
      document.getElementById('over-total-products').innerText = products.length;

      // Load slides count
      const sRes = await fetch('/api/slider');
      const slides = await sRes.json();
      document.getElementById('over-total-slides').innerText = slides.length;

      // Load inquiries list & count
      const iRes = await fetch('/api/admin/inquiries');
      if (iRes.ok) {
        const inquiries = await iRes.json();
        
        // Count new items
        const newCount = inquiries.filter(i => i.status === 'new').length;
        document.getElementById('over-new-inquiries').innerText = newCount;
        
        // Render 5 recent inquiries on dashboard
        const tbody = document.getElementById('overview-inquiries-table');
        tbody.innerHTML = '';
        const recents = inquiries.slice(0, 5);

        if (recents.length === 0) {
          tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">No contact inquiries received yet.</td></tr>';
          return;
        }

        recents.forEach(item => {
          const dateStr = new Date(item.created_at).toLocaleDateString();
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>${dateStr}</td>
            <td><strong>${item.name}</strong><br><small>${item.email}</small></td>
            <td>${item.company || '-'}</td>
            <td>${item.product_interest || '-'}</td>
            <td><span class="badge badge-${item.type}">${item.type}</span></td>
            <td><span class="badge badge-${item.status}">${item.status}</span></td>
            <td><button class="btn btn-secondary btn-sm select-inquiry-pane">View Inbox</button></td>
          `;
          
          tr.querySelector('.select-inquiry-pane').addEventListener('click', () => {
            document.getElementById('menu-item-inquiries').click();
          });

          tbody.appendChild(tr);
        });
      }
    } catch (e) {
      console.error('Error loading dashboard overview:', e);
    }
  }

  // -------------------------------------------------------------
  // Panel 2: Hero Slider Manager
  // -------------------------------------------------------------
  const btnAddSlide = document.getElementById('btn-add-slide');
  const modalSlide = document.getElementById('modal-slide');
  const slideForm = document.getElementById('slide-form');

  if (btnAddSlide && modalSlide) {
    btnAddSlide.addEventListener('click', () => {
      document.getElementById('slide-modal-title-text').innerText = 'Add Slider Banner';
      slideForm.reset();
      document.getElementById('slide-id').value = '';
      modalSlide.classList.add('active');
    });
  }

  async function loadSliders() {
    const container = document.getElementById('slider-list-container');
    if (!container) return;

    try {
      const res = await fetch('/api/slider');
      const slides = await res.json();
      container.innerHTML = '';

      if (slides.length === 0) {
        container.innerHTML = '<div style="grid-column:1/-1; text-align:center; padding:3rem;">No slides available. Add a slide banner.</div>';
        return;
      }

      slides.forEach(slide => {
        const card = document.createElement('div');
        card.className = 'item-panel-card';
        card.innerHTML = `
          <div class="item-panel-img">
            <img src="${slide.image_path}" alt="Slide banner background">
          </div>
          <div class="item-panel-body">
            <div class="item-panel-title">${slide.title}</div>
            <div style="font-size:0.75rem; color:var(--color-gold); font-weight:700;">${slide.badge || 'NO BADGE'}</div>
            <div class="item-panel-desc">${slide.subtitle}</div>
            <div style="font-size:0.75rem; font-weight:bold; margin-top:0.25rem;">Sort Order: ${slide.sort_order}</div>
          </div>
          <div class="item-panel-actions">
            <button class="btn btn-secondary btn-sm edit-slide-btn">Edit</button>
            <button class="btn btn-danger btn-sm delete-slide-btn">Delete</button>
          </div>
        `;

        card.querySelector('.edit-slide-btn').addEventListener('click', () => {
          document.getElementById('slide-modal-title-text').innerText = 'Edit Slider Banner';
          document.getElementById('slide-id').value = slide.id;
          document.getElementById('slide-badge').value = slide.badge || '';
          document.getElementById('slide-title').value = slide.title || '';
          document.getElementById('slide-subtitle').value = slide.subtitle || '';
          document.getElementById('slide-btn1-txt').value = slide.button_text_1 || '';
          document.getElementById('slide-btn1-lnk').value = slide.button_link_1 || '';
          document.getElementById('slide-btn2-txt').value = slide.button_text_2 || '';
          document.getElementById('slide-btn2-lnk').value = slide.button_link_2 || '';
          document.getElementById('slide-sort').value = slide.sort_order || 0;
          modalSlide.classList.add('active');
        });

        card.querySelector('.delete-slide-btn').addEventListener('click', async () => {
          if (confirm('Are you sure you want to delete this slide banner?')) {
            try {
              const delRes = await fetch(`/api/admin/slider/${slide.id}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('Slide banner deleted successfully.');
                loadSliders();
              } else {
                showNotification('Failed to delete slide.', true);
              }
            } catch (e) {
              showNotification('Network error occurred.', true);
            }
          }
        });

        container.appendChild(card);
      });
    } catch (e) {
      console.error('Error loading slider list:', e);
    }
  }

  if (slideForm) {
    slideForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const slideId = document.getElementById('slide-id').value;
      const formData = new FormData(slideForm);
      
      const method = slideId ? 'PUT' : 'POST';
      const url = slideId ? `/api/admin/slider/${slideId}` : '/api/admin/slider';

      try {
        const res = await fetch(url, {
          method: method,
          body: formData
        });

        if (res.ok) {
          showNotification(slideId ? 'Slide updated successfully!' : 'Slide added successfully!');
          modalSlide.classList.remove('active');
          loadSliders();
        } else {
          const errData = await res.json();
          showNotification(errData.error || 'Failed to save slide content.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving slide.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 3: About & Stats Manager
  // -------------------------------------------------------------
  const aboutStatsForm = document.getElementById('about-stats-form');

  async function loadAboutStats() {
    if (!aboutStatsForm) return;

    try {
      const res = await fetch('/api/about');
      const data = await res.json();

      if (data.about_title) document.getElementById('about-title').value = data.about_title;
      if (data.about_subtitle) document.getElementById('about-subtitle').value = data.about_subtitle;
      if (data.about_text_1) document.getElementById('about-text-1').value = data.about_text_1;
      if (data.about_text_2) document.getElementById('about-text-2').value = data.about_text_2;

      if (data.stat_exp_num) document.getElementById('stat-exp-number').value = data.stat_exp_num;
      if (data.stat_exp_label) document.getElementById('stat-exp-label').value = data.stat_exp_label;

      if (data.stat_countries_num) document.getElementById('stat-countries-number').value = data.stat_countries_num;
      if (data.stat_countries_label) document.getElementById('stat-countries-label').value = data.stat_countries_label;

      if (data.stat_products_num) document.getElementById('stat-products-number').value = data.stat_products_num;
      if (data.stat_products_label) document.getElementById('stat-products-label').value = data.stat_products_label;

      if (data.stat_clients_num) document.getElementById('stat-clients-number').value = data.stat_clients_num;
      if (data.stat_clients_label) document.getElementById('stat-clients-label').value = data.stat_clients_label;

      if (data.about_image_1) document.getElementById('about-img1-preview').src = data.about_image_1;
      if (data.about_image_2) document.getElementById('about-img2-preview').src = data.about_image_2;

    } catch (e) {
      console.error('Error fetching about settings:', e);
    }
  }

  if (aboutStatsForm) {
    aboutStatsForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(aboutStatsForm);

      try {
        const res = await fetch('/api/admin/about', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          showNotification('About Us settings, stats and pictures updated successfully!');
          loadAboutStats(); // Refresh preview images
        } else {
          showNotification('Failed to update stats data.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving stats.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 3.1: Purenutrilock™ Technology Manager
  // -------------------------------------------------------------
  const purenutrilockForm = document.getElementById('purenutrilock-form');

  async function loadPurenutrilockData() {
    if (!purenutrilockForm) return;

    try {
      const res = await fetch('/api/about');
      const data = await res.json();

      if (data.purenutrilock_title) document.getElementById('pnl-title').value = data.purenutrilock_title;
      if (data.purenutrilock_subtitle) document.getElementById('pnl-subtitle').value = data.purenutrilock_subtitle;
      if (data.purenutrilock_desc) document.getElementById('pnl-desc').value = data.purenutrilock_desc;

      if (data.purenutrilock_image) document.getElementById('pnl-img-preview').src = data.purenutrilock_image;

      if (data.purenutrilock_feat1_title) document.getElementById('pnl-f1-title').value = data.purenutrilock_feat1_title;
      if (data.purenutrilock_feat1_desc) document.getElementById('pnl-f1-desc').value = data.purenutrilock_feat1_desc;

      if (data.purenutrilock_feat2_title) document.getElementById('pnl-f2-title').value = data.purenutrilock_feat2_title;
      if (data.purenutrilock_feat2_desc) document.getElementById('pnl-f2-desc').value = data.purenutrilock_feat2_desc;

      if (data.purenutrilock_feat3_title) document.getElementById('pnl-f3-title').value = data.purenutrilock_feat3_title;
      if (data.purenutrilock_feat3_desc) document.getElementById('pnl-f3-desc').value = data.purenutrilock_feat3_desc;

      if (data.purenutrilock_feat4_title) document.getElementById('pnl-f4-title').value = data.purenutrilock_feat4_title;
      if (data.purenutrilock_feat4_desc) document.getElementById('pnl-f4-desc').value = data.purenutrilock_feat4_desc;

    } catch (e) {
      console.error('Error fetching purenutrilock data:', e);
    }
  }

  if (purenutrilockForm) {
    purenutrilockForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(purenutrilockForm);

      try {
        const res = await fetch('/api/admin/about', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          showNotification('Purenutrilock™ Technology details updated successfully!');
          loadPurenutrilockData(); // Refresh preview image
        } else {
          showNotification('Failed to update Purenutrilock™ details.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving Purenutrilock details.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 3.2: Homepage Badges Bar Manager
  // -------------------------------------------------------------
  const badgesForm = document.getElementById('badges-form');

  async function loadBadgesData() {
    if (!badgesForm) return;

    try {
      const res = await fetch('/api/about');
      const data = await res.json();

      for (let i = 1; i <= 6; i++) {
        const preview = document.getElementById(`badge-img-preview-${i}`);
        if (preview) {
          if (data[`badge_image_${i}`]) {
            preview.src = data[`badge_image_${i}`];
            preview.style.display = 'block';
          } else {
            preview.style.display = 'none';
          }
        }
      }

    } catch (e) {
      console.error('Error fetching badge stats:', e);
    }
  }

  if (badgesForm) {
    badgesForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const formData = new FormData(badgesForm);

      try {
        const res = await fetch('/api/admin/about', {
          method: 'POST',
          body: formData
        });

        if (res.status === 401) {
          showNotification('Session expired. Please log in again.', true);
          setTimeout(() => window.location.href = '/login', 1200);
          return;
        }

        if (res.ok) {
          showNotification('Homepage Badges Bar updated successfully!');
          loadBadgesData();
        } else {
          const errData = await res.json().catch(() => ({}));
          showNotification(errData.error || 'Failed to update Badges Bar.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving Badges Bar.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 3.6: General Contact Details Manager
  // -------------------------------------------------------------
  const contactDetailsForm = document.getElementById('contact-details-form');

  async function loadContactDetails() {
    if (!contactDetailsForm) return;

    try {
      const res = await fetch('/api/about');
      const data = await res.json();

      if (data.contact_phone) document.getElementById('contact-phone').value = data.contact_phone;
      if (data.contact_whatsapp) document.getElementById('contact-whatsapp').value = data.contact_whatsapp;
      if (data.contact_email) document.getElementById('contact-email').value = data.contact_email;
      if (data.contact_address) document.getElementById('contact-address').value = data.contact_address;

      if (data.contact_facebook) document.getElementById('contact-facebook').value = data.contact_facebook;
      if (data.contact_linkedin) document.getElementById('contact-linkedin').value = data.contact_linkedin;
      if (data.contact_instagram) document.getElementById('contact-instagram').value = data.contact_instagram;
      if (data.contact_youtube) document.getElementById('contact-youtube').value = data.contact_youtube;

      if (data.site_logo) document.getElementById('contact-logo-preview').src = data.site_logo;

    } catch (e) {
      console.error('Error fetching contact settings:', e);
    }
  }

  if (contactDetailsForm) {
    contactDetailsForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(contactDetailsForm);

      try {
        const res = await fetch('/api/admin/about', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          showNotification('General contact details and website logo updated successfully!');
          loadContactDetails(); // Refresh logo preview
        } else {
          showNotification('Failed to update contact details.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving contact details.', true);
      }
    });
  }

  // Setup real-time preview helper for file uploads
  function setupImagePreview(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    if (input && preview) {
      input.addEventListener('change', () => {
        const file = input.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e) => {
            preview.src = e.target.result;
            preview.style.display = 'block';
          };
          reader.readAsDataURL(file);
        }
      });
    }
  }

  setupImagePreview('about-img1-file', 'about-img1-preview');
  setupImagePreview('about-img2-file', 'about-img2-preview');
  setupImagePreview('contact-logo-file', 'contact-logo-preview');
  setupImagePreview('pnl-img-file', 'pnl-img-preview');
  for (let i = 1; i <= 6; i++) {
    setupImagePreview(`badge-img-file-${i}`, `badge-img-preview-${i}`);
  }

  // -------------------------------------------------------------
  // Panel 4: Products & Categories Manager
  // -------------------------------------------------------------
  const btnAddProduct = document.getElementById('btn-add-product');
  const modalProduct = document.getElementById('modal-product');
  const productForm = document.getElementById('product-form');
  const productCategorySelect = document.getElementById('product-category');

  const btnAddCategory = document.getElementById('btn-add-category');
  const modalCategory = document.getElementById('modal-category');
  const categoryAddForm = document.getElementById('category-add-form');

  if (btnAddProduct && modalProduct) {
    btnAddProduct.addEventListener('click', () => {
      document.getElementById('product-modal-title-text').innerText = 'Add Product Card';
      productForm.reset();
      document.getElementById('product-id').value = '';
      document.getElementById('product-edit-existing-images-wrapper').style.display = 'none';
      document.getElementById('product-edit-images-list').innerHTML = '';
      modalProduct.classList.add('active');
    });
  }

  if (btnAddCategory && modalCategory) {
    btnAddCategory.addEventListener('click', () => {
      loadCategoriesList();
      modalCategory.classList.add('active');
    });
  }

  // Categories Selector for Product Form
  async function loadCategoriesSelect() {
    if (!productCategorySelect) return;
    try {
      const res = await fetch('/api/categories');
      const categories = await res.json();
      productCategorySelect.innerHTML = '';
      categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.innerText = cat.name;
        productCategorySelect.appendChild(opt);
      });
    } catch (e) {
      console.error('Error fetching categories:', e);
    }
  }

  // Categories CRUD List
  async function loadCategoriesList() {
    const tbody = document.getElementById('category-list-table');
    if (!tbody) return;

    try {
      const res = await fetch('/api/categories');
      const categories = await res.json();
      tbody.innerHTML = '';

      if (categories.length === 0) {
        tbody.innerHTML = '<tr><td colspan="2" style="text-align:center;">No product categories exist.</td></tr>';
        return;
      }

      categories.forEach(cat => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${cat.name}</strong><br><small>slug: ${cat.slug}</small></td>
          <td><button class="btn btn-danger btn-sm delete-cat-btn">Delete</button></td>
        `;

        tr.querySelector('.delete-cat-btn').addEventListener('click', async () => {
          if (confirm(`Delete category "${cat.name}"? Note: This deletes all products in this category.`)) {
            try {
              const delRes = await fetch(`/api/admin/categories/${cat.id}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('Category deleted successfully.');
                loadCategoriesList();
                loadCategoriesSelect();
                loadProducts(); // refresh products list
              } else {
                showNotification('Failed to delete category.', true);
              }
            } catch (err) {
              showNotification('Network error.', true);
            }
          }
        });

        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error('Error loading category lists:', e);
    }
  }

  if (categoryAddForm) {
    categoryAddForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = document.getElementById('category-name');
      const name = input.value.trim();

      try {
        const res = await fetch('/api/admin/categories', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ name })
        });

        if (res.ok) {
          showNotification('Category created successfully!');
          input.value = '';
          loadCategoriesList();
          loadCategoriesSelect();
        } else {
          const errData = await res.json();
          showNotification(errData.error || 'Failed to create category.', true);
        }
      } catch (err) {
        showNotification('Connection error while adding category.', true);
      }
    });
  }

  // Products CRUD List
  async function loadProducts() {
    const container = document.getElementById('product-list-container');
    if (!container) return;

    try {
      const res = await fetch('/api/products');
      const products = await res.json();
      container.innerHTML = '';

      if (products.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;">No products registered in system. Add a product.</div>';
        return;
      }

      products.forEach(prod => {
        const list = prod.images ? prod.images.split(',') : [];
        const primaryImage = list[0] || '/uploads/onion.jpg';

        const card = document.createElement('div');
        card.className = 'item-panel-card';
        card.innerHTML = `
          <div class="item-panel-img">
            <img src="${primaryImage}" alt="${prod.title}">
          </div>
          <div class="item-panel-body">
            <div class="item-panel-title">${prod.title}</div>
            <div style="font-size:0.75rem; color:var(--color-primary-light); font-weight:700; text-transform:uppercase;">
              ${prod.category_name} ${prod.is_featured ? '<span style="color:var(--color-gold); font-size:0.7rem;">★ Featured</span>' : ''}
            </div>
            <div class="item-panel-desc">${prod.description}</div>
          </div>
          <div class="item-panel-actions">
            <button class="btn btn-secondary btn-sm edit-prod-btn">Edit</button>
            <button class="btn btn-danger btn-sm delete-prod-btn">Delete</button>
          </div>
        `;

        card.querySelector('.edit-prod-btn').addEventListener('click', () => {
          document.getElementById('product-modal-title-text').innerText = 'Edit Product Details';
          document.getElementById('product-id').value = prod.id;
          document.getElementById('product-category').value = prod.category_id;
          document.getElementById('product-title').value = prod.title;
          document.getElementById('product-desc').value = prod.description;
          
          // specifications parsing
          let specsString = '';
          try {
            specsString = typeof prod.specifications === 'string' 
              ? JSON.stringify(JSON.parse(prod.specifications), null, 2)
              : JSON.stringify(prod.specifications, null, 2);
          } catch(e) {
            specsString = prod.specifications;
          }
          document.getElementById('product-specs').value = specsString;
          document.getElementById('product-featured').checked = prod.is_featured === 1;

          // Render existing images to allow retaining
          const wrapper = document.getElementById('product-edit-existing-images-wrapper');
          const listDiv = document.getElementById('product-edit-images-list');
          listDiv.innerHTML = '';
          
          if (prod.images) {
            wrapper.style.display = 'block';
            const imgUrls = prod.images.split(',');
            imgUrls.forEach(url => {
              const wrap = document.createElement('div');
              wrap.style.cssText = 'position:relative; width:60px; height:60px; border:1px solid #ddd; border-radius:4px; overflow:hidden;';
              wrap.innerHTML = `
                <img src="${url}" style="width:100%; height:100%; object-fit:cover;">
                <input type="hidden" name="existing_images" value="${url}">
                <button type="button" class="del-existing-img-btn" style="position:absolute; top:2px; right:2px; background:rgba(239,68,68,0.8); color:white; border:none; width:16px; height:16px; border-radius:50%; font-size:10px; cursor:pointer; display:flex; align-items:center; justify-content:center;">&times;</button>
              `;
              
              wrap.querySelector('.del-existing-img-btn').addEventListener('click', () => {
                wrap.remove();
                if (listDiv.children.length === 0) {
                  wrapper.style.display = 'none';
                }
              });

              listDiv.appendChild(wrap);
            });
          } else {
            wrapper.style.display = 'none';
          }

          modalProduct.classList.add('active');
        });

        card.querySelector('.delete-prod-btn').addEventListener('click', async () => {
          if (confirm(`Are you sure you want to delete product "${prod.title}"?`)) {
            try {
              const delRes = await fetch(`/api/admin/products/${prod.id}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('Product deleted successfully.');
                loadProducts();
              } else {
                showNotification('Failed to delete product.', true);
              }
            } catch (err) {
              showNotification('Network connection error.', true);
            }
          }
        });

        container.appendChild(card);
      });
    } catch (e) {
      console.error('Error fetching products catalog:', e);
    }
  }

  if (productForm) {
    productForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const prodId = document.getElementById('product-id').value;
      const specsValue = document.getElementById('product-specs').value.trim();
      
      // JSON validation
      if (!validateJSON(specsValue)) {
        showNotification('Invalid specifications JSON. Format must match: {"Key": "Value"}', true);
        return;
      }

      const formData = new FormData(productForm);
      
      // If we are editing, append current existing images that were NOT deleted from the UI
      if (prodId) {
        formData.delete('existing_images'); // clear default formData scan
        const existingInputs = document.querySelectorAll('#product-edit-images-list input[name="existing_images"]');
        existingInputs.forEach(input => {
          formData.append('existing_images', input.value);
        });
      }

      const method = prodId ? 'PUT' : 'POST';
      const url = prodId ? `/api/admin/products/${prodId}` : '/api/admin/products';

      try {
        const res = await fetch(url, {
          method: method,
          body: formData
        });

        if (res.ok) {
          showNotification(prodId ? 'Product details updated successfully!' : 'Product added to catalogue successfully!');
          modalProduct.classList.remove('active');
          loadProducts();
        } else {
          const errData = await res.json();
          showNotification(errData.error || 'Failed to save product details.', true);
        }
      } catch (err) {
        showNotification('Connection error while saving product.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 5: Process steps manager
  // -------------------------------------------------------------
  const modalProcess = document.getElementById('modal-category'); // wait process has own modal
  const processForm = document.getElementById('process-form');
  const modalProc = document.getElementById('modal-process');

  async function loadProcessSteps() {
    const tbody = document.getElementById('process-steps-table');
    if (!tbody) return;

    try {
      const res = await fetch('/api/process-steps');
      const steps = await res.json();
      tbody.innerHTML = '';

      steps.forEach(step => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>0${step.step_number}</strong></td>
          <td><strong>${step.title}</strong><br><small>icon: ${step.icon}</small></td>
          <td>${step.description}</td>
          <td><button class="btn btn-secondary btn-sm edit-proc-btn">Edit Details</button></td>
        `;

        tr.querySelector('.edit-proc-btn').addEventListener('click', () => {
          if (modalProc) {
            document.getElementById('process-id').value = step.id;
            document.getElementById('process-step-num-display').value = `Step 0${step.step_number} - (${step.icon})`;
            document.getElementById('process-title').value = step.title;
            document.getElementById('process-desc').value = step.description;
            modalProc.classList.add('active');
          }
        });

        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error('Error fetching process list:', e);
    }
  }

  if (processForm && modalProc) {
    processForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const id = document.getElementById('process-id').value;
      const title = document.getElementById('process-title').value;
      const description = document.getElementById('process-desc').value;

      try {
        const res = await fetch('/api/admin/process', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ id, title, description })
        });

        if (res.ok) {
          showNotification('Process step details saved successfully.');
          modalProc.classList.remove('active');
          loadProcessSteps();
        } else {
          showNotification('Failed to update process details.', true);
        }
      } catch (err) {
        showNotification('Connection error while updating process details.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 6: Certifications Manager
  // -------------------------------------------------------------
  const btnAddCert = document.getElementById('btn-add-cert');
  const modalCert = document.getElementById('modal-cert');
  const certForm = document.getElementById('cert-form');

  if (btnAddCert && modalCert) {
    btnAddCert.addEventListener('click', () => {
      certForm.reset();
      modalCert.classList.add('active');
    });
  }

  async function loadCertifications() {
    const container = document.getElementById('certs-list-container');
    if (!container) return;

    try {
      const res = await fetch('/api/certifications');
      const certs = await res.json();
      container.innerHTML = '';

      if (certs.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 2rem;">No certification credentials registered.</div>';
        return;
      }

      certs.forEach(cert => {
        const card = document.createElement('div');
        card.className = 'sum-card';
        card.style.flexDirection = 'column';
        card.style.gap = '1rem';
        card.innerHTML = `
          <div style="height:60px; display:flex; align-items:center; justify-content:center;">
            <img src="${cert.logo_path}" style="max-height:100%; width:auto;">
          </div>
          <div style="text-align:center;">
            <h3 style="font-size:0.9rem; font-weight:700; color:var(--color-primary-light);">${cert.name}</h3>
          </div>
          <button class="btn btn-danger btn-sm delete-cert-btn" style="width:100%; justify-content:center;">Delete Logo</button>
        `;

        card.querySelector('.delete-cert-btn').addEventListener('click', async () => {
          if (confirm(`Remove certification badge "${cert.name}"?`)) {
            try {
              const delRes = await fetch(`/api/admin/certs/${cert.id}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('Certification removed successfully.');
                loadCertifications();
              } else {
                showNotification('Failed to remove certification.', true);
              }
            } catch (err) {
              showNotification('Network error.', true);
            }
          }
        });

        container.appendChild(card);
      });
    } catch (e) {
      console.error('Error fetching certifications list:', e);
    }
  }

  if (certForm) {
    certForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const formData = new FormData(certForm);
      
      try {
        const res = await fetch('/api/admin/certs', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          showNotification('Certification badge uploaded successfully.');
          modalCert.classList.remove('active');
          loadCertifications();
        } else {
          showNotification('Failed to save certification details.', true);
        }
      } catch (err) {
        showNotification('Connection error while uploading cert.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 7: Media Library
  // -------------------------------------------------------------
  const mediaUploadForm = document.getElementById('media-upload-form');
  const mediaFileInput = document.getElementById('media-file-input');

  async function loadMediaLibrary() {
    const container = document.getElementById('media-list-container');
    if (!container) return;

    try {
      const res = await fetch('/api/admin/media');
      const mediaList = await res.json();
      container.innerHTML = '';

      if (mediaList.length === 0) {
        container.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 3rem;">No media files uploaded yet.</div>';
        return;
      }

      mediaList.forEach(file => {
        const card = document.createElement('div');
        card.className = 'media-card';
        card.innerHTML = `
          <div class="media-thumb">
            <img src="${file.url}" alt="${file.filename}">
          </div>
          <div class="media-name" title="${file.filename}">${file.filename}</div>
          <div class="media-actions">
            <button class="btn btn-secondary btn-sm copy-link-btn" title="Copy file URL link" style="padding:4px;"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m-5 10h5m-5-4h5M9 7h.01"/></svg></button>
            <button class="btn btn-danger btn-sm delete-file-btn" title="Delete file" style="padding:4px;"><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
          </div>
        `;

        card.querySelector('.copy-link-btn').addEventListener('click', () => {
          navigator.clipboard.writeText(file.url).then(() => {
            showNotification('Static file URL link copied to clipboard!');
          }).catch(err => {
            showNotification('Failed to copy. Standard path is: ' + file.url, true);
          });
        });

        card.querySelector('.delete-file-btn').addEventListener('click', async () => {
          if (confirm(`Permanently delete uploaded file "${file.filename}"?`)) {
            try {
              const delRes = await fetch(`/api/admin/media/${file.filename}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('File deleted successfully.');
                loadMediaLibrary();
              } else {
                showNotification('Failed to delete file.', true);
              }
            } catch (err) {
              showNotification('Network connection error.', true);
            }
          }
        });

        container.appendChild(card);
      });
    } catch (e) {
      console.error('Error fetching media library:', e);
    }
  }

  if (mediaUploadForm) {
    mediaUploadForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const formData = new FormData(mediaUploadForm);

      try {
        const res = await fetch('/api/admin/media/upload', {
          method: 'POST',
          body: formData
        });

        if (res.ok) {
          showNotification('Image uploaded to library successfully!');
          mediaFileInput.value = '';
          loadMediaLibrary();
        } else {
          showNotification('Upload operation failed.', true);
        }
      } catch (err) {
        showNotification('Connection error while uploading file.', true);
      }
    });
  }

  // -------------------------------------------------------------
  // Panel 8: Inquiries Inbox List
  // -------------------------------------------------------------
  async function loadInquiries() {
    const tbody = document.getElementById('inquiries-list-table');
    if (!tbody) return;

    try {
      const res = await fetch('/api/admin/inquiries');
      const inquiries = await res.json();
      tbody.innerHTML = '';

      if (inquiries.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem;">No user submissions found in database.</td></tr>';
        return;
      }

      inquiries.forEach(item => {
        const dateStr = new Date(item.created_at).toLocaleString();
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${dateStr}</strong></td>
          <td>
            <strong>${item.name}</strong><br>
            <small>Email: ${item.email}</small><br>
            <small>Phone: ${item.phone || 'N/A'}</small><br>
            <small>Company: ${item.company || 'N/A'}</small>
          </td>
          <td>
            <strong>Interest Area: ${item.product_interest || 'General'}</strong><br>
            <span style="white-space: pre-line; display: block; font-size:0.8rem; margin-top:0.25rem; color:#475569; max-height:120px; overflow-y:auto; padding:0.5rem; background:#f8fafc; border:1px solid #e2e8f0; border-radius:4px;">${item.message}</span>
          </td>
          <td><span class="badge badge-${item.type}">${item.type}</span></td>
          <td>
            <select class="form-control status-select" style="padding: 0.25rem; font-size: 0.8rem; width: 100px;">
              <option value="new" ${item.status === 'new' ? 'selected' : ''}>New</option>
              <option value="read" ${item.status === 'read' ? 'selected' : ''}>Read</option>
              <option value="archived" ${item.status === 'archived' ? 'selected' : ''}>Archived</option>
            </select>
          </td>
          <td>
            <button class="btn btn-danger btn-sm delete-inquiry-btn">Delete</button>
          </td>
        `;

        tr.querySelector('.status-select').addEventListener('change', async (e) => {
          const status = e.target.value;
          try {
            const upd = await fetch(`/api/admin/inquiries/${item.id}/status`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ status })
            });
            if (upd.ok) {
              showNotification('Inquiry status updated successfully.');
            } else {
              showNotification('Failed to update status.', true);
            }
          } catch (err) {
            showNotification('Network connection error.', true);
          }
        });

        tr.querySelector('.delete-inquiry-btn').addEventListener('click', async () => {
          if (confirm('Permanently delete this inquiry record?')) {
            try {
              const delRes = await fetch(`/api/admin/inquiries/${item.id}`, { method: 'DELETE' });
              if (delRes.ok) {
                showNotification('Inquiry record deleted.');
                loadInquiries();
              } else {
                showNotification('Failed to delete inquiry record.', true);
              }
            } catch (err) {
              showNotification('Network error.', true);
            }
          }
        });

        tbody.appendChild(tr);
      });
    } catch (e) {
      console.error('Error fetching inquiries inbox:', e);
    }
  }

  // -------------------------------------------------------------
  // Panel 9: Change Password Form
  // -------------------------------------------------------------
  const changePasswordForm = document.getElementById('change-password-form');
  if (changePasswordForm) {
    changePasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const currentPassword = document.getElementById('current-password').value;
      const newPassword = document.getElementById('new-password').value;

      try {
        const res = await fetch('/api/admin/change-password', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ currentPassword, newPassword })
        });

        if (res.ok) {
          showNotification('Admin password updated successfully!');
          changePasswordForm.reset();
        } else {
          const errData = await res.json();
          showNotification(errData.error || 'Failed to update admin credentials.', true);
        }
      } catch (err) {
        showNotification('Connection error while changing credentials.', true);
      }
    });
  }

});
