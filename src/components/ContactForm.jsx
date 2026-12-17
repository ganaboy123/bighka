import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import StarBorder from './StarBorder';
import './ContactForm.css';

const readAppearance = () => ({
  light: document.documentElement.dataset.theme === 'light',
  paused: document.body.dataset.backgroundState === 'paused'
});

export default function ContactForm() {
  const [{ light, paused }, setAppearance] = useState(readAppearance);

  useEffect(() => {
    const update = () => setAppearance(readAppearance());
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['data-background-state'] });
    update();
    return () => observer.disconnect();
  }, []);

  const border = {
    as: 'span',
    color: light ? '#6544ca' : '#c4b5fd',
    trailColor: light ? '#2563eb' : '#67c4ff',
    duration: 5,
    stars: 1,
    trailLength: .22,
    thickness: 1.2,
    radius: 12,
    glow: .75,
    hover: 'brighten',
    sparkle: true,
    clickPulse: true,
    theme: light ? 'light' : 'dark',
    backgroundColor: light ? '#faf8ff' : '#11121f',
    textColor: light ? '#24203b' : '#f5f3ff',
    borderColor: light ? '#cec5e3' : '#40364f',
    paused
  };

  return <>
    <div className="form-row">
      <label htmlFor="contact-name">
        <span>Your name</span>
        <StarBorder {...border} className="contact-field">
          <input id="contact-name" name="name" autoComplete="name" required placeholder="What should I call you?" />
        </StarBorder>
      </label>
      <label htmlFor="contact-email">
        <span>Your email</span>
        <StarBorder {...border} className="contact-field" direction="counterclockwise">
          <input id="contact-email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
        </StarBorder>
      </label>
    </div>
    <label htmlFor="contact-subject">
      <span>What’s this about?</span>
      <StarBorder {...border} className="contact-field" duration={6}>
        <select id="contact-subject" name="subject" required defaultValue="">
          <option value="" disabled>Choose a topic</option>
          <option>Product or software project</option>
          <option>UI/UX and product design</option>
          <option>Research or creative technology</option>
          <option>Something else</option>
        </select>
      </StarBorder>
    </label>
    <label htmlFor="contact-message">
      <span>A little more</span>
      <StarBorder {...border} className="contact-field" duration={7} trailLength={.18}>
        <textarea id="contact-message" name="message" rows={4} minLength={10} required placeholder="Tell me what you have in mind…" />
      </StarBorder>
    </label>
    <div className="form-submit-row">
      <StarBorder {...border} as="button" className="submit-button contact-submit" type="submit" radius={999} duration={4}>
        Prepare message <ArrowUpRight size={19} aria-hidden="true" />
      </StarBorder>
      <p id="form-status" aria-live="polite">Opens your email app with a draft to Harrison.</p>
    </div>
  </>;
}
