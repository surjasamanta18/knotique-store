/**
 * Knotique — Bespoke Custom Form Module (Vanilla JS)
 * Handles client validation for custom crochet requests, mailto string generator, and success state feedback.
 */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('bespokeForm');
  if (!form) return;

  initBespokeForm(form);
});

function initBespokeForm(form) {
  const requiredInputs = form.querySelectorAll('.form-control[required]');

  requiredInputs.forEach(input => {
    input.addEventListener('blur', () => validateField(input));
    input.addEventListener('input', () => {
      if (input.classList.contains('error')) validateField(input);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let isValid = true;
    requiredInputs.forEach(input => {
      if (!validateField(input)) isValid = false;
    });

    if (!isValid) {
      const firstError = form.querySelector('.form-control.error');
      if (firstError) firstError.focus();
      return;
    }

    processBespokeSubmit(form);
  });
}

function validateField(input) {
  const val = input.value.trim();
  let valid = true;

  if (input.required && !val) {
    valid = false;
  } else if (input.type === 'email' && val) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) valid = false;
  }

  if (!valid) {
    input.classList.add('error');
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.classList.remove('error');
    input.removeAttribute('aria-invalid');
  }

  return valid;
}

function processBespokeSubmit(form) {
  const name = document.getElementById('clientName')?.value.trim() || '';
  const email = document.getElementById('clientEmail')?.value.trim() || '';
  const phone = document.getElementById('clientPhone')?.value.trim() || 'Not provided';
  const category = document.getElementById('itemCategory')?.value || 'Custom Crochet Item';
  const dimensions = document.getElementById('itemDimensions')?.value.trim() || 'Standard / Flexible';
  const colorPref = document.getElementById('colorPreference')?.value.trim() || 'Custom Choice';
  const occasion = document.getElementById('itemOccasion')?.value || 'Personal Use';
  const budget = document.getElementById('budgetRange')?.value || 'Standard';
  const timeline = document.getElementById('timeline')?.value || 'Flexible';
  const notes = document.getElementById('specialNotes')?.value.trim() || 'None';

  const subject = encodeURIComponent(`Bespoke Custom Inquiry — ${name}`);
  const bodyText = `Hello Knotique Studio Team,

I would like to request a custom handmade crochet order. Here are my details and specifications:

• Client Name: ${name}
• Email: ${email}
• Phone: ${phone}

• Item Category: ${category}
• Desired Size & Dimensions: ${dimensions}
• Color & Yarn Preference: ${colorPref}
• Occasion / Usage: ${occasion}

• Budget Range: ${budget}
• Desired Timeline: ${timeline}

• Custom Notes & Special Details:
${notes}

Thank you!`;

  const mailtoUrl = `mailto:hello@knotique.com?subject=${subject}&body=${encodeURIComponent(bodyText)}`;

  // Show Success Confirmation Card
  const successBox = document.getElementById('bespokeSuccessBox');
  if (successBox) {
    successBox.classList.add('show');
    successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  setTimeout(() => {
    window.location.href = mailtoUrl;
  }, 600);

  form.reset();
}
