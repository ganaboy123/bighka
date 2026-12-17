import { ArrowUpRight, Mail } from 'lucide-react';
import { SiGithub } from 'react-icons/si';
import { contactEmails, socialProfiles } from '../contact-details';
import './ContactLinks.css';

export default function ContactLinks({ footer = false }: { footer?: boolean }) {
  return <nav className={`contact-links${footer ? ' contact-links--footer' : ''}`} aria-label="Direct contact and social links">
    {!footer && <h2>Reach me directly.</h2>}
    <ul>
      {contactEmails.map(email => <li key={email}>
        <a href={`mailto:${email}`}>
          <Mail size={18} aria-hidden="true" />
          <span>{email}</span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </li>)}
      {socialProfiles.map(profile => <li key={profile.href}>
        <a href={profile.href} target="_blank" rel="noopener noreferrer">
          <SiGithub size={18} aria-hidden="true" />
          <span>{profile.name} <small>{profile.handle}</small></span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </li>)}
    </ul>
  </nav>;
}
