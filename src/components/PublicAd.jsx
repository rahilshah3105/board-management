import { AdSlot, SponsorCard, MINT_CONFIG } from '../mint-ui';

/**
 * Monetisation block for public Chintamani pages only.
 * Never render this inside authenticated admin screens, fund records or
 * live scoring, to protect the ad account and member privacy.
 */
export default function PublicAd({ slot = 'bottom' }) {
  const client = import.meta.env.VITE_ADSENSE_CLIENT_ID;
  const topSlot = import.meta.env.VITE_ADSENSE_TOP_SLOT;
  const bottomSlot = import.meta.env.VITE_ADSENSE_BOTTOM_SLOT;
  const adSlot = slot === 'top' ? topSlot : bottomSlot;

  return (
    <section className="public-ad" aria-label="Sponsorship">
      <AdSlot client={client} slot={adSlot} minHeight={90} />
      <SponsorCard
        title="Support grassroots cricket"
        description="Reach players, parents and local cricket fans on public association pages. Sponsorships help cover ground, equipment and hosting costs."
        cta="Sponsor the association"
        href={`mailto:${MINT_CONFIG.sponsorEmail}?subject=Sponsoring%20Shree%20Chintamani%20Cricket%20Association`}
        disclosure="Public pages only. No ads inside admin, fund or live-scoring screens."
      />
    </section>
  );
}
