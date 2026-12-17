import { createRoot } from 'react-dom/client';
import { createPortal } from 'react-dom';
import ContactForm from './components/ContactForm';
import ContactLinks from './components/ContactLinks';
import { primaryEmail } from './contact-details';

const form = document.querySelector<HTMLFormElement>('#contact-form');
const linksHost = document.querySelector<HTMLElement>('[data-contact-links]');

if (form) {
  form.dataset.recipient = primaryEmail;
  linksHost?.replaceChildren();
  createRoot(form).render(<>
    <ContactForm />
    {linksHost && createPortal(<ContactLinks />, linksHost)}
  </>);
}
