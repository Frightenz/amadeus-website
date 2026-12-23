'use strict';
const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
menu.hidden = false;
menu.closest('header').classList.add('enhanced');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('expanded', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('expanded')) {
    setMenu(false);
    menu.focus();
  } else if (event.key === 'Tab' && !event.shiftKey && event.target === menu && nav.classList.contains('expanded')) {
    event.preventDefault();
    nav.querySelector('a').focus();
  }
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target) && !nav.contains(event.target)) setMenu(false);
});
const screenImage = document.querySelector('#screen');
const steps = document.querySelectorAll('.steps details');
steps.forEach(step => {
  step.addEventListener('toggle', () => {
    if (!step.open) return;
    for (const other of steps) if (other !== step) other.open = false;
    screenImage.src = step.dataset.image;
    screenImage.alt = step.dataset.alt;
  });
});
const email = document.querySelector('#email');
if (email) {
  const address = email.textContent.trim();
  email.href = 'mailto:' + address;
  const copy = document.querySelector('#copy');
  if (navigator.clipboard?.writeText) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      const status = document.querySelector('#copy-status');
      try {
        await navigator.clipboard.writeText(address);
        status.textContent = 'Email address copied.';
      } catch {
        status.textContent = 'Select the address to copy it manually.';
      }
    });
  }
}
