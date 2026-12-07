import { EnergyFacility } from './EnergyFacility';
import { electricityMixId, programmeSettingsPrefix } from './routes';
import './energyMixLink.css';

export function EnergyMixLink() {
  return (
    <a className="energy-mix-link" aria-label="Compare energy mixes" href={`#${programmeSettingsPrefix}${electricityMixId}`}>
      <span className="energy-mix-link__landscape" aria-hidden="true">
        <EnergyFacility kind="solar" />
        <EnergyFacility kind="wind" />
      </span>
      <span className="energy-mix-link__copy">
        <strong>Compare energy mixes <span aria-hidden="true">→</span></strong>
        <small>Follow the illustrated timeline. Compare costs and test a calm night.</small>
      </span>
    </a>
  );
}
