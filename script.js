/**
 * Summit Roofing & Exteriors — Interactive Scripts
 * - Sticky header shadow
 * - Inline 'Request Free Estimate' validation (:user-invalid + ARIA sync) & confirmation
 * - Service-card quick-select into the hero estimate form
 * - Interactive Before & After comparison slider
 * - Native <dialog> mobile drawer with closedby="any" fallback
 */

(() => {
  'use strict';

  const header = document.getElementById('site-header');
  const estimateCard = document.getElementById('estimate-card');
  const estimateForm = document.getElementById('estimate-form');
  const estimateConfirmation = document.getElementById('estimate-confirmation');
  const leadNameInput = document.getElementById('lead-name');
  const leadServiceSelect = document.getElementById('lead-service');
  const resetEstimateBtn = document.getElementById('reset-estimate-btn');

  const compareSlider = document.getElementById('compare-slider');
  const compareClip = document.getElementById('compare-before-clip');
  const compareDivider = document.getElementById('compare-divider');

  const mobileNavDialog = document.getElementById('mobile-nav-dialog');
  const openMobileNavBtn = document.getElementById('open-mobile-nav');
  const closeMobileNavBtn = document.getElementById('close-mobile-nav');

  // 1. Sticky Header Elevation
  const onScroll = () => {
    header.classList.toggle('is-scrolled', window.scrollY > 12);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 2. Interactive Before & After Slider
  const updateComparison = (val) => {
    const pct = Math.min(95, Math.max(5, Number(val)));
    compareClip.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    compareDivider.style.left = `${pct}%`;
  };
  if (compareSlider) {
    compareSlider.addEventListener('input', (e) => updateComparison(e.target.value));
    updateComparison(compareSlider.value);
  }

  // 3. Service Pre-Selection & Smooth Scroll to Estimate Form
  const focusEstimateForm = (serviceName = '') => {
    estimateForm.hidden = false;
    estimateConfirmation.hidden = true;
    if (serviceName) {
      const opt = Array.from(leadServiceSelect.options).find((o) => o.value === serviceName);
      if (opt) leadServiceSelect.value = serviceName;
    }
    estimateCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => leadNameInput.focus({ preventScroll: true }), 350);
  };

  document.querySelectorAll('[data-select-service]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      focusEstimateForm(btn.getAttribute('data-select-service') || '');
    });
  });

  document.querySelectorAll('[data-focus-estimate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      setTimeout(() => leadNameInput.focus({ preventScroll: true }), 350);
    });
  });

  // 4. Native <dialog> Mobile Drawer + closedby="any" Fallback
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    mobileNavDialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e, mobileNavDialog);
    });
    mobileNavDialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e, mobileNavDialog)) mobileNavDialog.close();
    });
  }

  openMobileNavBtn.addEventListener('click', () => {
    if (!mobileNavDialog.open) mobileNavDialog.showModal();
  });
  closeMobileNavBtn.addEventListener('click', () => mobileNavDialog.close());
  mobileNavDialog.querySelectorAll('[data-close-drawer]').forEach((el) => {
    el.addEventListener('click', () => mobileNavDialog.close());
  });

  // 5. Post-Interaction Form Validation + ARIA Sync
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) =>
      n.replaceWith(`${n.getAttribute('aria-label')}: `)
    );
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 450);
  };

  const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const syncAria = (el, announce = false) => {
    if (!el.matches?.('input, select')) return;
    const invalid =
      (supportsUserInvalid && el.matches(':user-invalid')) ||
      el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  estimateForm.querySelectorAll('input, select').forEach((el) => syncAria(el));
  estimateForm.addEventListener('blur', (e) => syncAria(e.target, true), true);
  estimateForm.addEventListener('input', (e) => {
    const el = e.target;
    if (el.classList?.contains('user-invalid-fallback') && el.validity?.valid) {
      el.classList.remove('user-invalid-fallback');
      el.classList.add('user-valid-fallback');
    }
    if (el.hasAttribute?.('aria-invalid')) syncAria(el);
  });
  estimateForm.addEventListener('change', (e) => {
    const el = e.target;
    if (el.classList?.contains('user-invalid-fallback') && el.validity?.valid) {
      el.classList.remove('user-invalid-fallback');
      el.classList.add('user-valid-fallback');
    }
    syncAria(el, true);
  }, true);

  estimateForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!estimateForm.checkValidity()) {
      const invalidFields = Array.from(estimateForm.querySelectorAll('input, select')).filter(
        (el) => !el.validity.valid
      );
      invalidFields.forEach((el) => {
        el.classList.add('user-invalid-fallback');
        announced.add(el);
        syncAria(el);
      });
      if (invalidFields[0]) invalidFields[0].focus();
      return;
    }

    const data = new FormData(estimateForm);
    const name = String(data.get('leadName') || '').trim();
    const phone = String(data.get('leadPhone') || '').trim();
    const service = String(data.get('leadService') || '');
    const refCode = `SUM-${Math.floor(100000 + Math.random() * 900000)}`;

    document.getElementById('confirm-name').textContent = name;
    document.getElementById('confirm-phone').textContent = phone;
    document.getElementById('confirm-ref').textContent = refCode;
    document.getElementById('confirm-service').textContent = service;

    estimateForm.hidden = true;
    estimateConfirmation.hidden = false;
    resetEstimateBtn.focus({ preventScroll: true });
  });

  resetEstimateBtn.addEventListener('click', () => {
    estimateForm.reset();
    estimateForm.querySelectorAll('input, select').forEach((el) => {
      el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
      syncAria(el);
    });
    estimateForm.hidden = false;
    estimateConfirmation.hidden = true;
    leadNameInput.focus();
  });
})();
