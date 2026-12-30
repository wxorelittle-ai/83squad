(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  const images = Array.from(document.querySelectorAll('img[data-image-key]'));
  if (images.length) {
    const imageKeys = [...new Set(images.map((image) => image.dataset.imageKey).filter(Boolean))];
    Promise.all(imageKeys.map((key) =>
      fetch(`./assets/case-${key}.txt`)
        .then((response) => {
          if (!response.ok) throw new Error(`Image request failed: ${response.status}`);
          return response.text();
        })
        .then((data) => [key, data.trim()])
    ))
      .then((entries) => {
        const payload = Object.fromEntries(entries);
        images.forEach((image) => {
          const data = payload[image.dataset.imageKey];
          if (data) image.src = `data:image/webp;base64,${data}`;
        });
      })
      .catch(() => images.forEach((image) => image.classList.add('image-unavailable')));
  }

  function setAccordion(trigger, open) {
    const content = document.getElementById(trigger.getAttribute('aria-controls'));
    const item = trigger.closest('[data-slot="accordion-item"]');
    trigger.setAttribute('aria-expanded', String(open));
    trigger.dataset.state = open ? 'open' : 'closed';
    if (item) item.dataset.state = open ? 'open' : 'closed';
    if (content) {
      content.hidden = !open;
      content.dataset.state = open ? 'open' : 'closed';
    }
  }

  document.querySelectorAll('[data-accordion-trigger]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const willOpen = trigger.getAttribute('aria-expanded') !== 'true';
      const group = trigger.closest('.service-list, .faq-list');
      if (willOpen && group) {
        group.querySelectorAll('[data-accordion-trigger][aria-expanded="true"]').forEach((other) => {
          if (other !== trigger) setAccordion(other, false);
        });
      }
      setAccordion(trigger, willOpen);
    });
  });

  function syncBodyLock() {
    document.body.style.overflow = document.querySelector('dialog[open]') ? 'hidden' : '';
  }

  function openDialog(id) {
    const dialog = document.getElementById(id);
    if (!(dialog instanceof HTMLDialogElement)) return;
    document.querySelectorAll('dialog[open]').forEach((other) => {
      if (other !== dialog) other.close();
    });
    if (!dialog.open) dialog.showModal();
    syncBodyLock();
  }

  document.querySelectorAll('[data-dialog-open]').forEach((button) => {
    button.addEventListener('click', () => openDialog(button.dataset.dialogOpen));
  });

  document.querySelectorAll('dialog').forEach((dialog) => {
    dialog.querySelectorAll('[data-slot="dialog-close"]').forEach((button) => {
      button.addEventListener('click', () => dialog.close());
    });
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', syncBodyLock);
  });

  function navigateTo(hash) {
    const target = document.querySelector(hash);
    if (!target) return;
    window.history.pushState(null, '', hash);
    window.setTimeout(() => target.scrollIntoView({ behavior: scrollBehavior, block: 'start' }), 80);
  }

  document.querySelectorAll('.mobile-nav a, .mobile-menu-cta, .dialog-contact').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const dialog = link.closest('dialog');
      if (dialog) dialog.close();
      navigateTo(link.getAttribute('href'));
    });
  });

  document.querySelectorAll('.choose-service').forEach((button) => {
    button.addEventListener('click', () => {
      const select = document.getElementById('service');
      select.value = button.dataset.service || '';
      select.dispatchEvent(new Event('change', { bubbles: true }));
      document.getElementById('contact').scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    });
  });

  const form = document.getElementById('contact-form');
  const fields = {
    name: {
      input: document.getElementById('name'),
      errorId: 'name-error',
      validate: (value) => value.trim().length >= 2,
      message: 'Укажите имя — минимум 2 символа.',
    },
    contact: {
      input: document.getElementById('contact-way'),
      errorId: 'contact-error',
      validate: (value) => value.trim().length >= 5,
      message: 'Оставьте телефон, email или ник в Telegram.',
    },
    message: {
      input: document.getElementById('task'),
      errorId: 'task-error',
      validate: (value) => value.trim().length >= 10,
      message: 'Опишите задачу хотя бы в 10 символах.',
    },
  };
  const success = form.querySelector('.form-success');

  function clearSuccess() {
    success.textContent = '';
  }

  function clearError(field) {
    field.input.removeAttribute('aria-invalid');
    field.input.removeAttribute('aria-describedby');
    document.getElementById(field.errorId)?.remove();
  }

  function showError(field) {
    clearError(field);
    field.input.setAttribute('aria-invalid', 'true');
    field.input.setAttribute('aria-describedby', field.errorId);
    const error = document.createElement('span');
    error.className = 'field-error';
    error.id = field.errorId;
    error.textContent = field.message;
    field.input.insertAdjacentElement('afterend', error);
  }

  Object.values(fields).forEach((field) => {
    field.input.addEventListener('input', () => {
      clearError(field);
      clearSuccess();
    });
  });
  document.getElementById('service').addEventListener('change', clearSuccess);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    clearSuccess();
    let valid = true;
    Object.values(fields).forEach((field) => {
      if (field.validate(field.input.value)) {
        clearError(field);
      } else {
        showError(field);
        valid = false;
      }
    });
    if (valid) success.textContent = '✓ Всё заполнено. Демо проверено — данные не отправлены.';
  });
})();
