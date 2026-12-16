import { MarketingNavbar } from './marketing-navbar';
import { HeroSection } from './hero-section';
import { MarketingFooter } from './marketing-footer';
import { MarketingContent } from './marketing-content';
import './landing.css';

export function LandingPage() {
  return <main className="marketing-page">
    <MarketingNavbar/>
    <HeroSection/>
    <MarketingContent/>
    <MarketingFooter/>
  </main>;
}
