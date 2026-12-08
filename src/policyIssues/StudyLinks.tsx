import dieselArt from '../assets/diesel-study.webp';
import housingArt from '../assets/housing-study.webp';
import healthArt from '../assets/health-study.webp';
import { dieselResilienceId, housingOwnershipSection, programmeSettingsPrefix } from './programmes/routes';
import './studyVisuals.css';

const studies = [
  { image: dieselArt, href: programmeSettingsPrefix + dieselResilienceId, title: 'Diesel reserves', question: 'How long can deliveries keep up?' },
  { image: housingArt, href: housingOwnershipSection, title: 'Housing near work', question: 'What does a shorter commute cost?' },
  { image: healthArt, href: programmeSettingsPrefix + 'preventive-health', title: 'Preventive health', question: 'What limits enrolment at the clinic?' },
];

export function StudyLinks() {
  return <nav className="study-links" aria-label="Illustrated policy comparisons">
    {studies.map(({ image, href, title, question }) => <a key={href} href={'#' + href}>
      <img src={image} alt="" width="1200" height="400" />
      <span><strong>{title}<i aria-hidden="true">↗</i></strong><small>{question}</small></span>
    </a>)}
  </nav>;
}
