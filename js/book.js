// ===========================================================
// Pryme Socials — Book a Free Business Review page-specific behavior
// Handles form validation and submission.
//
// NOTE FOR DEVELOPER: this is wired to Web3Forms (free tier,
// no backend required) as a placeholder submission endpoint.
// Replace YOUR_ACCESS_KEY_HERE with a real Web3Forms access key
// (https://web3forms.com) tied to Pryme Socials's destination email,
// or swap the fetch target for a different form handler if
// preferred once Pryme Socials's final email is confirmed.
// ===========================================================

document.addEventListener('DOMContentLoaded', () => {
  initBookingForm();
  prefillTopicFromQuery();
});

const WEB3FORMS_ACCESS_KEY = 'YOUR_ACCESS_KEY_HERE'; // placeholder — replace before launch

function initBookingForm() {
  const form = document.getElementById('businessReviewForm');
  const status = document.getElementById('formStatus');
  if (!form || !status) return;
  // BUSINESS TYPE -> INDUSTRY dependent selects
  const businessTypeSelect = form.querySelector('#businessType');
  const industrySelect = form.querySelector('#industry');
  const industryOtherInput = form.querySelector('#industryOther');
  const serviceNeedSelect = form.querySelector('#serviceNeed');
  const specificServicesRow = form.querySelector('#specificServicesRow');
  const specificServiceCheckboxes = form.querySelectorAll('input[name="specificServices[]"]');
  const specificServiceCount = form.querySelector('#specificServiceCount');
  const improveField = form.querySelector('#improve');
  const IMPROVE_MIN = 30;
  const bookingGrid = document.querySelector('.booking-grid');
  const calendarWrap = document.getElementById('bookingCalendar');
  const formWrap = document.querySelector('.booking-form-wrap');
  let _calendlyKeyHandler = null;
  let _calendlyOverlayClickHandler = null;

  function updateSpecificServiceCount() {
    if (!specificServiceCount) return;
    const selectedCount = Array.from(specificServiceCheckboxes).filter((checkbox) => checkbox.checked).length;
    specificServiceCount.textContent = `${selectedCount} selected`;
  }

  function updateSpecificServicesVisibility() {
    const isSpecific = serviceNeedSelect && serviceNeedSelect.value === 'Specific services';
    if (specificServicesRow) {
      specificServicesRow.style.display = isSpecific ? '' : 'none';
      specificServicesRow.setAttribute('aria-hidden', isSpecific ? 'false' : 'true');
    }
    if (!isSpecific) {
      specificServiceCheckboxes.forEach((checkbox) => {
        checkbox.checked = false;
      });
      updateSpecificServiceCount();
    }
  }

  specificServiceCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener('change', updateSpecificServiceCount);
  });

  if (serviceNeedSelect) {
    serviceNeedSelect.addEventListener('change', () => {
      updateSpecificServicesVisibility();
      updateSpecificServiceCount();
    });
  }
  updateSpecificServicesVisibility();
  updateSpecificServiceCount();

  function closeCalendarModal() {
    if (!calendarWrap) return;
    calendarWrap.classList.remove('modal-center');
    calendarWrap.style.display = 'none';
    if (formWrap) formWrap.style.display = '';
    if (bookingGrid) bookingGrid.classList.add('single-center');
    document.body.style.overflow = '';
    if (_calendlyKeyHandler) {
      document.removeEventListener('keydown', _calendlyKeyHandler);
      _calendlyKeyHandler = null;
    }
    // remove explicit close button listener if added
    if (calendarWrap && calendarWrap.__closeBtn) {
      calendarWrap.__closeBtn.removeEventListener('click', closeCalendarModal);
      delete calendarWrap.__closeBtn;
    }
  }

  function showCalendarModal() {
    if (!calendarWrap) return;
    calendarWrap.style.display = '';
    calendarWrap.classList.add('modal-center');
    if (bookingGrid) bookingGrid.classList.remove('single-center');
    if (formWrap) formWrap.style.display = 'none';
    document.body.style.overflow = 'hidden';

    // init Calendly widget if available
    const cWidget = calendarWrap.querySelector('.calendly-inline-widget');
    try {
      const dataUrl = cWidget && (cWidget.getAttribute('data-url') || cWidget.dataset.url);
      const already = cWidget && cWidget.getAttribute('data-calendly-initialized') === 'true';
      if (window.Calendly && cWidget && dataUrl && !already) {
        window.Calendly.initInlineWidget({ url: dataUrl, parentElement: cWidget });
        cWidget.setAttribute('data-calendly-initialized', 'true');
      }
    } catch (err) {}

    calendarWrap.scrollIntoView({ behavior: 'smooth' });

    // close on ESC
    _calendlyKeyHandler = (ev) => {
      if (ev.key === 'Escape') closeCalendarModal();
    };
    document.addEventListener('keydown', _calendlyKeyHandler);

    // wire explicit close button (do NOT close when clicking backdrop)
    const closeBtn = calendarWrap.querySelector('.modal-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeCalendarModal);
      // store reference so we can remove the listener on close
      calendarWrap.__closeBtn = closeBtn;
    }
  }

  // If the calendar is hidden on load, add helper class to centre the form
  if (bookingGrid && calendarWrap && (calendarWrap.style.display === 'none' || window.getComputedStyle(calendarWrap).display === 'none')) {
    bookingGrid.classList.add('single-center');
  }

  // Legacy cascading industry selects have been removed; the booking form now uses independent fields.

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Enforce minimum character count for the 'improve' field
    if (improveField) {
      const text = (improveField.value || '').trim();
      if (text.length < IMPROVE_MIN) {
        const msg = `Please enter at least ${IMPROVE_MIN} characters.`;
        try {
          improveField.setCustomValidity(msg);
          improveField.reportValidity();
        } catch (err) {
          // fallback to form-level message
          status.textContent = msg;
          status.classList.add('is-error');
        }
        improveField.focus();
        return;
      } else {
        improveField.setCustomValidity('');
      }
    }

    if (serviceNeedSelect && serviceNeedSelect.value === 'Specific services') {
      const selected = Array.from(specificServiceCheckboxes).some((checkbox) => checkbox.checked);
      if (!selected) {
        const msg = 'Please choose at least one specific service.';
        status.textContent = msg;
        status.classList.add('is-error');
        if (specificServiceCheckboxes.length) {
          specificServiceCheckboxes[0].focus();
        }
        return;
      }
    }

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const submitBtn = form.querySelector('.form-submit');
    const originalText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending…';
    status.textContent = '';
    status.className = 'form-status';

    const formData = new FormData(form);
    formData.append('access_key', WEB3FORMS_ACCESS_KEY);
    formData.append('subject', 'New Brand & Funnel Review Request — Pryme Socials');
    formData.append('from_name', 'Pryme Socials Website');

    try {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });
      const result = await response.json();

      if (result.success) {
        status.textContent = "Thank you — we've received your details. Pick a time below to confirm your review.";
        status.classList.add('is-success');
        form.reset();
        updateSpecificServicesVisibility();

        // Reveal and initialise the Calendly inline widget without navigating away
        const calendarWrap = document.getElementById('bookingCalendar');
        if (calendarWrap) {
          // add confirmation message above widget
          const existingMsg = calendarWrap.querySelector('.booking-confirmation');
          if (!existingMsg) {
            const msg = document.createElement('p');
            msg.className = 'booking-confirmation form-status is-success';
            msg.textContent = "Thank you — we've received your details. Please choose a time to confirm your review.";
            const cWidget = calendarWrap.querySelector('.calendly-inline-widget');
            calendarWrap.insertBefore(msg, cWidget || null);
          }
          showCalendarModal();
        }
      } else {
        throw new Error(result.message || 'Submission failed');
      }
    } catch (err) {
      status.textContent = "Something went wrong sending your details. Please try WhatsApp instead, or try again shortly.";
      status.classList.add('is-error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalText;
    }
  });
}

/* If a visitor arrives via a "Discuss this support" link with ?topic=,
   prefill the "what would you like to improve" field for a smoother handoff. */
function prefillTopicFromQuery() {
  const params = new URLSearchParams(window.location.search);
  const topic = params.get('topic');
  if (!topic) return;

  const labels = {
    visibility: 'Brand Visibility — consistent presence and recognition',
    process: 'Sales Funnel & Automation — connect visibility to conversion',
    scaling: 'Audience Engagement — keep your audience interested between launches',
    support: 'Standalone Services — website, video, graphics, or content on their own',
  };

  const field = document.getElementById('improve');
  if (field && labels[topic]) {
    field.value = `I'm interested in: ${labels[topic]}. `;
    field.focus();
    // Move cursor to end
    const len = field.value.length;
    field.setSelectionRange(len, len);
  }
}
