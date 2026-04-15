/**
 * Wishlist functionality for Shopify theme.
 * Handles adding/removing products to/from localStorage-based wishlist.
 */

(function() {
  'use strict';

  const WISHLIST_STORAGE_KEY = 'shopify_wishlist';

  /**
   * Get wishlist items from localStorage
   * @returns {Array} Array of wishlist product objects
   */
  function getWishlist() {
    try {
      const data = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error reading wishlist from localStorage:', e);
      return [];
    }
  }

  /**
   * Save wishlist items to localStorage
   * @param {Array} items - Array of wishlist product objects
   */
  function saveWishlist(items) {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Error saving wishlist to localStorage:', e);
    }
  }

  /**
   * Check if a product is in the wishlist
   * @param {number|string} productId - Product ID to check
   * @returns {boolean} True if product is in wishlist
   */
  function isInWishlist(productId) {
    const wishlist = getWishlist();
    return wishlist.some(item => item.id === productId || item.id === Number(productId));
  }

  /**
   * Toggle product in wishlist
   * @param {Object} productData - Product data object
   * @returns {Object} Object with action ('added' or 'removed') and updated wishlist
   */
  function toggleWishlist(productData) {
    let wishlist = getWishlist();
    const productId = Number(productData.id);
    const existingIndex = wishlist.findIndex(item => item.id === productId);

    if (existingIndex > -1) {
      // Remove from wishlist
      wishlist.splice(existingIndex, 1);
      saveWishlist(wishlist);
      return { action: 'removed', wishlist };
    } else {
      // Add to wishlist
      const item = {
        id: productId,
        handle: productData.handle,
        title: productData.title,
        price: productData.price,
        featuredImage: productData.image,
        variantId: productData.variantId,
        addedAt: Date.now()
      };
      wishlist.push(item);
      saveWishlist(wishlist);
      return { action: 'added', wishlist };
    }
  }

  /**
   * Update wishlist button UI state
   * @param {HTMLElement} button - Wishlist button element
   * @param {boolean} isActive - Whether the button should be active
   */
  function updateButtonState(button, isActive) {
    if (!button) return;
    
    if (isActive) {
      button.classList.add('product-card__wishlist--active', 'active');
      button.setAttribute('aria-pressed', 'true');
    } else {
      button.classList.remove('product-card__wishlist--active', 'active');
      button.setAttribute('aria-pressed', 'false');
    }
  }

  /**
   * Initialize wishlist buttons on page load
   */
  function initializeWishlistButtons() {
    const buttons = document.querySelectorAll('[data-product-id].product-card__wishlist');
    const wishlist = getWishlist();
    const wishlistIds = new Set(wishlist.map(item => item.id));

    buttons.forEach(button => {
      const productId = Number(button.dataset.productId);
      const isActive = wishlistIds.has(productId);
      updateButtonState(button, isActive);
    });
  }

  /**
   * Handle wishlist button click
   * @param {Event} event - Click event
   */
  function handleWishlistClick(event) {
    const button = event.target.closest('[data-product-id].product-card__wishlist');
    if (!button) return;

    event.preventDefault();

    const productData = {
      id: button.dataset.productId,
      handle: button.dataset.productHandle,
      title: button.dataset.productTitle,
      price: button.dataset.productPrice,
      image: button.dataset.productImage,
      variantId: button.dataset.variantId
    };

    const result = toggleWishlist(productData);
    const isActive = result.action === 'added';
    
    updateButtonState(button, isActive);

    // Dispatch custom event for other components to listen to
    window.dispatchEvent(new CustomEvent('wishlist:updated', {
      detail: {
        action: result.action,
        product: productData,
        wishlist: result.wishlist,
        count: result.wishlist.length
      }
    }));

    // Optional: Show feedback animation
    button.style.transform = 'scale(1.2)';
    setTimeout(() => {
      button.style.transform = '';
    }, 200);
  }

  /**
   * Render wishlist products in a container
   * @param {HTMLElement} container - Container element to render products into
   */
  function renderWishlistProducts(container) {
    if (!container) return;

    const wishlist = getWishlist();
    
    if (wishlist.length === 0) {
      container.innerHTML = `
        <div class="wishlist-empty">
          <p class="wishlist-empty__message">${window.Shopify?.locale?.['products.product.add_to_wishlist'] ? '' : ''}Your wishlist is empty</p>
          <a href="/collections/all" class="wishlist-empty__link">Continue shopping</a>
        </div>
      `;
      return;
    }

    const gridHtml = `
      <div class="wishlist-grid">
        ${wishlist.map(product => `
          <div class="wishlist-item" data-product-id="${product.id}">
            <!-- Product card will be rendered by Liquid snippet via template -->
          </div>
        `).join('')}
      </div>
    `;
    
    container.innerHTML = gridHtml;
  }

  // Initialize on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initializeWishlistButtons();
    });
  } else {
    initializeWishlistButtons();
  }

  // Event delegation for wishlist clicks
  document.addEventListener('click', handleWishlistClick);

  // Expose API globally
  window.ShopifyWishlist = {
    get: getWishlist,
    toggle: toggleWishlist,
    isInWishlist: isInWishlist,
    render: renderWishlistProducts,
    updateButtonState: updateButtonState
  };
})();
